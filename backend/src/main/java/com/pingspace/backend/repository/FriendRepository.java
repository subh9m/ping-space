package com.pingspace.backend.repository;

import com.pingspace.backend.model.Friend;
import com.pingspace.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FriendRepository extends JpaRepository<Friend, Long> {
    
    @Query("SELECT f FROM Friend f WHERE f.user1.id = :userId OR f.user2.id = :userId")
    List<Friend> findAllByUserId(java.util.UUID userId);

    List<Friend> findByUser1IdOrUser2Id(java.util.UUID user1Id, java.util.UUID user2Id);

    @Query("SELECT f FROM Friend f WHERE (f.user1.id = :user1Id AND f.user2.id = :user2Id) OR (f.user1.id = :user2Id AND f.user2.id = :user1Id)")
    Optional<Friend> findFriendshipByUserId(java.util.UUID user1Id, java.util.UUID user2Id);

    void deleteAllByUser1IdOrUser2Id(java.util.UUID user1Id, java.util.UUID user2Id);
}
