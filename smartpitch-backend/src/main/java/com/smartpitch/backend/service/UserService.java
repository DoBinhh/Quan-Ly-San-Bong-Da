package com.smartpitch.backend.service;

import com.smartpitch.backend.dto.response.UserResponse;

import java.util.List;

public interface UserService {
    List<UserResponse> getAllUsers();
    UserResponse getUserById(Long id);
    UserResponse getMyProfile(String email);
}