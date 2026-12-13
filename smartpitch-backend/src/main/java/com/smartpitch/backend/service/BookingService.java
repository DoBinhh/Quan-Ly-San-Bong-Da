package com.smartpitch.backend.service;

import com.smartpitch.backend.dto.request.BookingCreateRequest;
import com.smartpitch.backend.dto.request.BookingStatusUpdateRequest;
import com.smartpitch.backend.dto.response.BookingResponse;
import com.smartpitch.backend.dto.response.PitchAvailabilityResponse;
import com.smartpitch.backend.entity.enums.BookingStatus;
import com.smartpitch.backend.entity.enums.PitchType;

import java.time.LocalDate;
import java.util.List;

public interface BookingService {
    List<PitchAvailabilityResponse> getAvailability(LocalDate date, PitchType pitchType);
    BookingResponse createBooking(BookingCreateRequest request, String currentUserEmail);
    List<BookingResponse> getMyBookings(String currentUserEmail);
    BookingResponse getBookingByCode(String bookingCode, String currentUserEmail, boolean isAdmin);
    List<BookingResponse> getAllBookings(LocalDate date, BookingStatus status, String keyword);
    BookingResponse cancelBooking(Long id, String currentUserEmail, boolean isAdmin);
    BookingResponse updateBookingStatus(Long id, BookingStatusUpdateRequest request);
}