package com.pingspace.backend.service;

import com.pingspace.backend.dto.FriendRequestDto;
import com.pingspace.backend.dto.UserDto;
import com.pingspace.backend.dto.WsEvent;
import com.pingspace.backend.model.Friend;
import com.pingspace.backend.model.FriendRequest;
import com.pingspace.backend.model.User;
import com.pingspace.backend.model.enums.RequestStatus;
import com.pingspace.backend.repository.FriendRepository;
import com.pingspace.backend.repository.FriendRequestRepository;
import com.pingspace.backend.repository.UserRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class FriendService {

    private final FriendRepository friendRepository;
    private final FriendRequestRepository friendRequestRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public FriendService(FriendRepository friendRepository, FriendRequestRepository friendRequestRepository,
                         UserRepository userRepository, SimpMessagingTemplate messagingTemplate) {
        this.friendRepository = friendRepository;
        this.friendRequestRepository = friendRequestRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    public long getUsersCount() { return userRepository.count(); }
    public long getFriendsCount() { return friendRepository.count(); }
    public long getRequestsCount() { return friendRequestRepository.count(); }

    public List<UserDto> getFriends(String userId) {
        System.out.println("DEBUG (FriendService): Fetching friends for userId=" + userId);
        java.util.UUID id = java.util.UUID.fromString(userId);
        List<Friend> friends = friendRepository.findByUser1IdOrUser2Id(id, id);
        System.out.println("DEBUG (FriendService): Found " + friends.size() + " friend entities in DB");
        return friends.stream()
                .map(f -> {
                    java.util.UUID u1 = f.getUser1().getId();
                    java.util.UUID u2 = f.getUser2().getId();
                    System.out.println("DEBUG (FriendService): Map evaluation. Target=" + id + " u1=" + u1 + " u2=" + u2);
                    User friend = u1.equals(id) ? f.getUser2() : f.getUser1();
                    return new UserDto(friend);
                })
                .collect(Collectors.toList());
    }

    public List<FriendRequestDto> getPendingRequests(String userId) {
        System.out.println("DEBUG (FriendService): Fetching pending requests for userId=" + userId);
        User user = userRepository.findById(java.util.UUID.fromString(userId)).orElseThrow();
        return friendRequestRepository.findByReceiverAndStatus(user, RequestStatus.PENDING).stream()
                .map(FriendRequestDto::new)
                .collect(Collectors.toList());
    }

    @Transactional
    public FriendRequestDto sendRequest(String senderId, String targetId) {
        if (targetId == null) throw new RuntimeException("Invalid target");

        System.out.println("DEBUG (FriendService): Sending request from=" + senderId + " to=" + targetId);
        User sender = userRepository.findById(java.util.UUID.fromString(senderId)).orElseThrow();
        User receiver = userRepository.findById(java.util.UUID.fromString(targetId)).orElseThrow(() -> new RuntimeException("User not found: " + targetId));

        if (sender.getId().equals(receiver.getId())) throw new RuntimeException("Cannot send request to yourself");

        if (friendRepository.findFriendshipByUserId(sender.getId(), receiver.getId()).isPresent()) {
            throw new RuntimeException("Already friends");
        }
        
        if (friendRequestRepository.existsBySenderAndReceiverAndStatus(sender, receiver, RequestStatus.PENDING)) {
            throw new RuntimeException("Request already pending");
        }

        FriendRequest request = new FriendRequest();
        request.setSender(sender);
        request.setReceiver(receiver);
        request.setStatus(RequestStatus.PENDING);
        request = friendRequestRepository.save(request);

        FriendRequestDto dto = new FriendRequestDto(request);
        WsEvent event = new WsEvent(WsEvent.EventType.FRIEND_REQUEST, dto);
        System.out.println("DEBUG: Sending FRIEND_REQUEST event to " + receiver.getId().toString());

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                messagingTemplate.convertAndSendToUser(receiver.getId().toString(), "/queue/friend-requests", event);
            }
        });

        return dto;
    }

    @Transactional
    public void acceptRequest(Long requestId, String userId) {
        FriendRequest request = friendRequestRepository.findById(requestId).orElseThrow();
        if (!request.getReceiver().getId().toString().equals(userId)) {
            throw new RuntimeException("Not authorized");
        }

        request.setStatus(RequestStatus.ACCEPTED);
        friendRequestRepository.save(request);

        System.out.println("DEBUG (FriendService): Accepting request. senderId=" + request.getSender().getId() + " receiverId=" + request.getReceiver().getId());

        Friend friend = new Friend();
        friend.setUser1(request.getSender());
        friend.setUser2(request.getReceiver());
        friend = friendRepository.save(friend);

        System.out.println("DEBUG (FriendService): Saved Friend Entity! ID=" + friend.getId() + " user1=" + friend.getUser1().getId() + " user2=" + friend.getUser2().getId());

        System.out.println("DEBUG: Sending FRIEND_ACCEPTED event to " + request.getSender().getId() + " and " + request.getReceiver().getId());
        
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                // Notify Sender
                WsEvent event = new WsEvent(WsEvent.EventType.FRIEND_ACCEPTED, new UserDto(request.getReceiver()));
                messagingTemplate.convertAndSendToUser(request.getSender().getId().toString(), "/queue/friends", event);
                
                // Notify Receiver updates UI
                WsEvent eventReceiver = new WsEvent(WsEvent.EventType.FRIEND_ACCEPTED, new UserDto(request.getSender()));
                messagingTemplate.convertAndSendToUser(request.getReceiver().getId().toString(), "/queue/friends", eventReceiver);
            }
        });
    }

    @Transactional
    public void rejectRequest(Long requestId, String userId) {
        FriendRequest request = friendRequestRepository.findById(requestId).orElseThrow();
        if (!request.getReceiver().getId().toString().equals(userId)) {
            throw new RuntimeException("Not authorized");
        }
        request.setStatus(RequestStatus.REJECTED);
        friendRequestRepository.save(request);
    }

    @Transactional
    public void removeFriend(String userId, String friendId) {
        java.util.UUID uid = java.util.UUID.fromString(userId);
        java.util.UUID fid = java.util.UUID.fromString(friendId);
        Friend friendship = friendRepository.findFriendshipByUserId(uid, fid).orElseThrow();
        friendRepository.delete(friendship);
    }
}
