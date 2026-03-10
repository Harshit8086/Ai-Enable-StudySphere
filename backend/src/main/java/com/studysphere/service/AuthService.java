package com.studysphere.service;

import com.studysphere.dto.AuthResponse;
import com.studysphere.dto.LoginRequest;
import com.studysphere.dto.RegisterRequest;

public interface AuthService {
    AuthResponse register(RegisterRequest request);

    AuthResponse login(LoginRequest request);
}
