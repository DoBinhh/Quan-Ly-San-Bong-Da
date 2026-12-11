package com.smartpitch.backend.service;

import com.smartpitch.backend.dto.request.LoginRequest;
import com.smartpitch.backend.dto.request.RegisterRequest;
import com.smartpitch.backend.dto.response.AuthResponse;
import com.smartpitch.backend.dto.response.UserResponse;

public interface AuthService {
    AuthResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
    UserResponse getCurrentUser(String email);
}