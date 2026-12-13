package com.smartpitch.backend.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartpitch.backend.dto.request.BookingCreateRequest;
import com.smartpitch.backend.dto.request.BookingStatusUpdateRequest;
import com.smartpitch.backend.dto.request.PriceCalculationRequest;
import com.smartpitch.backend.dto.response.BookingResponse;
import com.smartpitch.backend.dto.response.PitchAvailabilityResponse;
import com.smartpitch.backend.dto.response.PriceCalculationResponse;
import com.smartpitch.backend.entity.Booking;
import com.smartpitch.backend.entity.Pitch;
import com.smartpitch.backend.entity.PitchRelation;
import com.smartpitch.backend.entity.User;
import com.smartpitch.backend.entity.enums.BookingStatus;
import com.smartpitch.backend.entity.enums.PitchStatus;
import com.smartpitch.backend.entity.enums.PitchType;
import com.smartpitch.backend.exception.BadRequestException;
import com.smartpitch.backend.exception.ResourceNotFoundException;
import com.smartpitch.backend.repository.BookingRepository;
import com.smartpitch.backend.repository.PitchRelationRepository;
import com.smartpitch.backend.repository.PitchRepository;
import com.smartpitch.backend.repository.UserRepository;
import com.smartpitch.backend.service.BookingService;
import com.smartpitch.backend.service.PricingRuleService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class BookingServiceImpl implements BookingService {

    private final BookingRepository bookingRepository;
    private final PitchRepository pitchRepository;
    private final PitchRelationRepository pitchRelationRepository;
    private final UserRepository userRepository;
    private final PricingRuleService pricingRuleService;
    private final ObjectMapper objectMapper;

    @Value("${app.booking.hold-minutes:10}")
    private long holdMinutes;

    @Override
    @Transactional(readOnly = true)
    public List<PitchAvailabilityResponse> getAvailability(LocalDate date, PitchType pitchType) {
        List<Pitch> pitches = (pitchType != null)
                ? pitchRepository.findByPitchType(pitchType)
                : pitchRepository.findAll();

        List<Booking> activeBookings = bookingRepository.findActiveBookingsByDate(date, LocalDateTime.now());
        List<PitchRelation> allRelations = pitchRelationRepository.findAll();

        // Xây map các sân liên kết (cha <-> con) cho từng sân
        Map<Long, Set<Long>> relatedMap = new HashMap<>();
        for (PitchRelation rel : allRelations) {
            Long parentId = rel.getParentPitch().getId();
            Long childId = rel.getChildPitch().getId();
            relatedMap.computeIfAbsent(parentId, k -> new HashSet<>()).add(childId);
            relatedMap.computeIfAbsent(childId, k -> new HashSet<>()).add(parentId);
        }

        List<PitchAvailabilityResponse> result = new ArrayList<>();
        for (Pitch pitch : pitches) {
            Set<Long> relatedIds = relatedMap.getOrDefault(pitch.getId(), Collections.emptySet());
            List<PitchAvailabilityResponse.BusySlot> busySlots = new ArrayList<>();

            for (Booking booking : activeBookings) {
                Long bookedPitchId = booking.getPitch().getId();
                if (bookedPitchId.equals(pitch.getId())) {
                    busySlots.add(PitchAvailabilityResponse.BusySlot.builder()
                            .startTime(booking.getStartTime())
                            .endTime(booking.getEndTime())
                            .reason("BOOKED")
                            .sourcePitchName(booking.getPitch().getName())
                            .bookingStatus(booking.getStatus())
                            .build());
                } else if (relatedIds.contains(bookedPitchId)) {
                    busySlots.add(PitchAvailabilityResponse.BusySlot.builder()
                            .startTime(booking.getStartTime())
                            .endTime(booking.getEndTime())
                            .reason("BLOCKED_BY_RELATED_PITCH")
                            .sourcePitchName(booking.getPitch().getName())
                            .bookingStatus(booking.getStatus())
                            .build());
                }
            }

            busySlots.sort(Comparator.comparing(PitchAvailabilityResponse.BusySlot::getStartTime));

            result.add(PitchAvailabilityResponse.builder()
                    .pitchId(pitch.getId())
                    .pitchName(pitch.getName())
                    .pitchType(pitch.getPitchType())
                    .isComposite(pitch.getIsComposite())
                    .status(pitch.getStatus())
                    .busySlots(busySlots)
                    .build());
        }

        return result;
    }

    @Override
    @Transactional
    public BookingResponse createBooking(BookingCreateRequest request, String currentUserEmail) {
        LocalDate today = LocalDate.now();
        if (request.getBookingDate().isBefore(today)) {
            throw new BadRequestException("Không thể đặt sân cho ngày trong quá khứ");
        }
        if (request.getBookingDate().isEqual(today) && !request.getStartTime().isAfter(LocalTime.now())) {
            throw new BadRequestException("Giờ bắt đầu phải sau thời điểm hiện tại");
        }

        User user = findUserByEmail(currentUserEmail);

        // 1. Gom tập sân cần khóa (chính nó + sân cha + sân con) và sắp xếp ID tăng dần tránh Deadlock
        Set<Long> relatedIdsSet = new TreeSet<>();
        relatedIdsSet.add(request.getPitchId());
        relatedIdsSet.addAll(pitchRelationRepository.findParentIdsByChildId(request.getPitchId()));
        relatedIdsSet.addAll(pitchRelationRepository.findChildIdsByParentId(request.getPitchId()));
        List<Long> sortedRelatedIds = new ArrayList<>(relatedIdsSet);

        // 2. Khóa PESSIMISTIC_WRITE (SELECT ... FOR UPDATE)
        List<Pitch> lockedPitches = pitchRepository.findAllByIdInForUpdate(sortedRelatedIds);
        Pitch targetPitch = lockedPitches.stream()
                .filter(p -> p.getId().equals(request.getPitchId()))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sân bóng với ID: " + request.getPitchId()));

        if (targetPitch.getStatus() != PitchStatus.ACTIVE) {
            throw new BadRequestException("Sân '" + targetPitch.getName() + "' hiện đang bảo trì, không thể đặt");
        }

        // 3. Kiểm tra trùng lịch trên toàn bộ nhóm sân liên kết
        LocalDateTime now = LocalDateTime.now();
        List<Booking> conflicts = bookingRepository.findConflictingBookings(
                sortedRelatedIds, request.getBookingDate(), request.getStartTime(), request.getEndTime(), now
        );
        if (!conflicts.isEmpty()) {
            String conflictPitchName = conflicts.get(0).getPitch().getName();
            throw new BadRequestException("Khung giờ này đã có người đặt hoặc bị khóa chéo bởi " + conflictPitchName);
        }

        // 4. Tính tiền động vắt khung giờ từ PricingRuleService
        PriceCalculationRequest priceReq = new PriceCalculationRequest();
        priceReq.setPitchType(targetPitch.getPitchType());
        priceReq.setBookingDate(request.getBookingDate());
        priceReq.setStartTime(request.getStartTime());
        priceReq.setEndTime(request.getEndTime());
        PriceCalculationResponse priceRes = pricingRuleService.calculatePrice(priceReq);

        String breakdownJson;
        try {
            breakdownJson = objectMapper.writeValueAsString(priceRes.getBreakdown());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Lỗi chuyển đổi chi tiết giá sang JSON", e);
        }

        // 5. Lấy thông tin khách (mặc định theo tài khoản đang đăng nhập nếu không truyền)
        String customerName = (request.getCustomerName() != null && !request.getCustomerName().isBlank())
                ? request.getCustomerName().trim()
                : user.getFullName();
        String customerPhone = (request.getCustomerPhone() != null && !request.getCustomerPhone().isBlank())
                ? request.getCustomerPhone().trim()
                : user.getPhone();

        Booking booking = Booking.builder()
                .bookingCode(generateBookingCode(request.getBookingDate()))
                .pitch(targetPitch)
                .user(user)
                .customerName(customerName)
                .customerPhone(customerPhone)
                .bookingDate(request.getBookingDate())
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .pitchPrice(priceRes.getTotalPrice())
                .depositAmount(priceRes.getDepositAmount())
                .priceBreakdownJson(breakdownJson)
                .status(BookingStatus.PENDING_PAYMENT)
                .expiredAt(now.plusMinutes(holdMinutes))
                .build();

        return BookingResponse.fromEntity(bookingRepository.save(booking));
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingResponse> getMyBookings(String currentUserEmail) {
        User user = findUserByEmail(currentUserEmail);
        return bookingRepository.findByUserIdOrderByBookingDateDescStartTimeDesc(user.getId())
                .stream()
                .map(BookingResponse::fromEntity)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public BookingResponse getBookingByCode(String bookingCode, String currentUserEmail, boolean isAdmin) {
        Booking booking = bookingRepository.findByBookingCode(bookingCode.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt sân với mã: " + bookingCode));

        if (!isAdmin) {
            User user = findUserByEmail(currentUserEmail);
            if (booking.getUser() == null || !booking.getUser().getId().equals(user.getId())) {
                throw new AccessDeniedException("Bạn không có quyền xem đơn đặt sân này");
            }
        }
        return BookingResponse.fromEntity(booking);
    }

    @Override
    @Transactional(readOnly = true)
    public List<BookingResponse> getAllBookings(LocalDate date, BookingStatus status, String keyword) {
        return bookingRepository.searchBookings(date, status, keyword)
                .stream()
                .map(BookingResponse::fromEntity)
                .toList();
    }

    @Override
    @Transactional
    public BookingResponse cancelBooking(Long id, String currentUserEmail, boolean isAdmin) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt sân với ID: " + id));

        if (!isAdmin) {
            User user = findUserByEmail(currentUserEmail);
            if (booking.getUser() == null || !booking.getUser().getId().equals(user.getId())) {
                throw new AccessDeniedException("Bạn không có quyền hủy đơn đặt sân này");
            }
        }

        if (booking.getStatus() == BookingStatus.COMPLETED
                || booking.getStatus() == BookingStatus.CANCELLED
                || booking.getStatus() == BookingStatus.EXPIRED) {
            throw new BadRequestException("Không thể hủy đơn đang ở trạng thái: " + booking.getStatus());
        }

        booking.setStatus(BookingStatus.CANCELLED);
        return BookingResponse.fromEntity(bookingRepository.save(booking));
    }

    @Override
    @Transactional
    public BookingResponse updateBookingStatus(Long id, BookingStatusUpdateRequest request) {
        Booking booking = bookingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt sân với ID: " + id));

        booking.setStatus(request.getStatus());
        return BookingResponse.fromEntity(bookingRepository.save(booking));
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản người dùng"));
    }

    private String generateBookingCode(LocalDate bookingDate) {
        String datePart = bookingDate.format(DateTimeFormatter.BASIC_ISO_DATE);
        String randomPart = UUID.randomUUID().toString().replace("-", "").substring(0, 6).toUpperCase();
        return "SP" + datePart + "-" + randomPart;
    }
}