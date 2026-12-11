package com.smartpitch.backend.service.impl;

import com.smartpitch.backend.dto.request.LoginRequest;
import com.smartpitch.backend.dto.request.RegisterRequest;
import com.smartpitch.backend.dto.response.AuthResponse;
import com.smartpitch.backend.dto.response.UserResponse;
import com.smartpitch.backend.entity.User;
import com.smartpitch.backend.entity.enums.UserRole;
import com.smartpitch.backend.exception.BadRequestException;
import com.smartpitch.backend.exception.ResourceNotFoundException;
import com.smartpitch.backend.repository.UserRepository;
import com.smartpitch.backend.security.CustomUserDetails;
import com.smartpitch.backend.security.JwtService;
import com.smartpitch.backend.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        String normalizedPhone = request.getPhone().trim();

        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new BadRequestException("Email này đã được sử dụng");
        }
        if (userRepository.existsByPhone(normalizedPhone)) {
            throw new BadRequestException("Số điện thoại này đã được đăng ký");
        }

        User user = User.builder()
                .fullName(request.getFullName().trim())
                .phone(normalizedPhone)
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .role(UserRole.CUSTOMER)
                .build();

        User savedUser = userRepository.save(user);
        CustomUserDetails userDetails = new CustomUserDetails(savedUser);
        String token = jwtService.generateToken(userDetails);

        return AuthResponse.builder()
                .accessToken(token)
                .expiresIn(jwtService.getExpirationMs())
                .user(UserResponse.fromEntity(savedUser))
                .build();
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getIdentifier().trim(),
                        request.getPassword()
                )
        );

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin tài khoản"));

        String token = jwtService.generateToken(userDetails);

        return AuthResponse.builder()
                .accessToken(token)
                .expiresIn(jwtService.getExpirationMs())
                .user(UserResponse.fromEntity(user))
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin người dùng"));
        return UserResponse.fromEntity(user);
    }
}