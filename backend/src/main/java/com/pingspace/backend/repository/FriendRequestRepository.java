package com.pingspace.backend.repository;

import com.pingspace.backend.model.FriendRequest;
import com.pingspace.backend.model.User;
import com.pingspace.backend.model.enums.RequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FriendRequestRepository extends JpaRepository<FriendRequest, Long> {
    List<FriendRequest> findByReceiverAndStatus(User receiver, RequestStatus status);
    
    Optional<FriendRequest> findBySenderAndReceiver(User sender, User receiver);
    
    boolean existsBySenderAndReceiverAndStatus(User sender, User receiver, RequestStatus status);

    void deleteAllBySenderOrReceiver(User sender, User receiver);
}
