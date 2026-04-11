package com.clinicakarine.core.controller;

import com.clinicakarine.config.JwtService;
import com.clinicakarine.core.dto.LoginRequest;
import com.clinicakarine.core.dto.RefreshRequest;
import com.clinicakarine.core.dto.TokenResponse;
import com.clinicakarine.core.model.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthenticationManager authManager;
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    @PostMapping("/login")
    public TokenResponse login(@Valid @RequestBody LoginRequest req) {
        authManager.authenticate(
            new UsernamePasswordAuthenticationToken(req.getEmail(), req.getPassword())
        );

        User user = (User) userDetailsService.loadUserByUsername(req.getEmail());
        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);

        return new TokenResponse(accessToken, refreshToken, user.getRole().name(), user.getNome(), user.getEmail());
    }

    @PostMapping("/refresh")
    public TokenResponse refresh(@Valid @RequestBody RefreshRequest req) {
        String email = jwtService.extractUsername(req.getRefreshToken());
        User user = (User) userDetailsService.loadUserByUsername(email);

        if (!jwtService.isTokenValid(req.getRefreshToken(), user)) {
            throw new RuntimeException("Refresh token inválido");
        }

        String accessToken = jwtService.generateAccessToken(user);
        return new TokenResponse(accessToken, req.getRefreshToken(), user.getRole().name(), user.getNome(), user.getEmail());
    }
}
