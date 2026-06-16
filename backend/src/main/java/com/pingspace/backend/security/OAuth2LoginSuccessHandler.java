package com.pingspace.backend.security;

import com.pingspace.backend.model.User;
import com.pingspace.backend.model.enums.AuthProvider;
import com.pingspace.backend.repository.UserRepository;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.util.Optional;

@Component
public class OAuth2LoginSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final JwtUtil jwtUtil;
    private final UserRepository userRepository;

    public OAuth2LoginSuccessHandler(JwtUtil jwtUtil, UserRepository userRepository) {
        this.jwtUtil = jwtUtil;
        this.userRepository = userRepository;
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response, Authentication authentication) throws IOException, ServletException {
        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
        String email = oAuth2User.getAttribute("email");
        String name = oAuth2User.getAttribute("name");
        String picture = oAuth2User.getAttribute("picture");

        User user;
        Optional<User> userOptional = userRepository.findByEmail(email);
        if (userOptional.isPresent()) {
            user = userOptional.get();
            if (!AuthProvider.GOOGLE.equals(user.getProvider())) {
                user.setProvider(AuthProvider.GOOGLE);
                user = userRepository.save(user);
            }
        } else {
            user = new User();
            user.setEmail(email);
            user.setPingId(generateUniquePingId());
            user.setUsername(email.split("@")[0] + "_" + System.currentTimeMillis() % 1000); 
            user.setProvider(AuthProvider.GOOGLE);
            user.setProfilePic(picture);
            user = userRepository.save(user);
        }

        String token = jwtUtil.generateTokenFromIdAndEmail(user.getId().toString(), user.getEmail());
        String targetUrl = UriComponentsBuilder.fromUriString("http://localhost:5173/oauth2/redirect")
                .queryParam("token", token)
                .build().toUriString();

        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }

    private String generateUniquePingId() {
        String pingId;
        do {
            pingId = "ping_" + java.util.UUID.randomUUID().toString().substring(0, 8);
        } while (userRepository.existsByPingId(pingId));
        return pingId;
    }
}
