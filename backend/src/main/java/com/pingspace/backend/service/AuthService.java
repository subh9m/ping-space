package com.pingspace.backend.service;

import com.pingspace.backend.dto.AuthResponse;
import com.pingspace.backend.dto.LoginRequest;
import com.pingspace.backend.dto.SignupRequest;
import com.pingspace.backend.dto.UserDto;
import com.pingspace.backend.model.User;
import com.pingspace.backend.model.enums.AuthProvider;
import com.pingspace.backend.repository.UserRepository;
import com.pingspace.backend.security.JwtUtil;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
    }

    public AuthResponse login(LoginRequest loginRequest) {
        // Authenticate using username (or email if we adapt CustomUserDetailsService)
        // Spring Security loadUserByUsername handles it
        // We will treat loginRequest.getEmail() as the username field
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequest.getEmail(),
                        loginRequest.getPassword()
                )
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String token = jwtUtil.generateToken(authentication);
        User user = userRepository.findByUsername(loginRequest.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));

        return new AuthResponse(token, new UserDto(user));
    }

    public AuthResponse register(SignupRequest signupRequest) {
        if (userRepository.existsByUsername(signupRequest.getUsername())) {
            throw new RuntimeException("Username is already taken");
        }
        if (userRepository.existsByEmail(signupRequest.getEmail())) {
            throw new RuntimeException("Email is already in use");
        }

        User user = new User();
        user.setPingId(generateUniquePingId());
        user.setUsername(signupRequest.getUsername());
        user.setEmail(signupRequest.getEmail());
        user.setPassword(passwordEncoder.encode(signupRequest.getPassword()));
        user.setProvider(AuthProvider.LOCAL);
        userRepository.save(user);

        // Auto login after registration
        return login(new LoginRequest(){{ setEmail(signupRequest.getUsername()); setPassword(signupRequest.getPassword()); }});
    }

    private String generateUniquePingId() {
        String pingId;
        do {
            pingId = "ping_" + java.util.UUID.randomUUID().toString().substring(0, 8);
        } while (userRepository.existsByPingId(pingId));
        return pingId;
    }
}
