package com.pingspace.backend.repository;

import com.pingspace.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;
import java.util.Optional;
@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByPingId(String pingId);
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    boolean existsByUsername(String username);
    boolean existsByPingId(String pingId);
    boolean existsByEmail(String email);
}
