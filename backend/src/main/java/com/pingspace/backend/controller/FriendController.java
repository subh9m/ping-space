package com.pingspace.backend.controller;

import com.pingspace.backend.dto.FriendRequestDto;
import com.pingspace.backend.dto.UserDto;
import com.pingspace.backend.service.FriendService;
import com.pingspace.backend.security.UserPrincipal;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/friends")
public class FriendController {

    private final FriendService friendService;

    public FriendController(FriendService friendService) {
        this.friendService = friendService;
    }

    @GetMapping
    public ResponseEntity<List<UserDto>> getFriends(@AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(friendService.getFriends(((UserPrincipal)userDetails).getId().toString()));
    }

    @GetMapping("/debug")
    public ResponseEntity<java.util.Map<String, Object>> debugDB() {
        java.util.Map<String, Object> stats = new java.util.HashMap<>();
        stats.put("usersCount", friendService.getUsersCount());
        stats.put("friendsCount", friendService.getFriendsCount());
        stats.put("requestsCount", friendService.getRequestsCount());
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/requests")
    public ResponseEntity<List<FriendRequestDto>> getRequests(@AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(friendService.getPendingRequests(((UserPrincipal)userDetails).getId().toString()));
    }

    @PostMapping("/request/{targetId}")
    public ResponseEntity<FriendRequestDto> sendRequest(@PathVariable String targetId, @AuthenticationPrincipal UserDetails userDetails) {
        return ResponseEntity.ok(friendService.sendRequest(((UserPrincipal)userDetails).getId().toString(), targetId));
    }

    @PostMapping("/request/{requestId}/accept")
    public ResponseEntity<Void> acceptRequest(@PathVariable Long requestId, @AuthenticationPrincipal UserDetails userDetails) {
        friendService.acceptRequest(requestId, ((UserPrincipal)userDetails).getId().toString());
        return ResponseEntity.ok().build();
    }

    @PostMapping("/request/{requestId}/reject")
    public ResponseEntity<Void> rejectRequest(@PathVariable Long requestId, @AuthenticationPrincipal UserDetails userDetails) {
        friendService.rejectRequest(requestId, ((UserPrincipal)userDetails).getId().toString());
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{friendId}")
    public ResponseEntity<Void> removeFriend(@PathVariable String friendId, @AuthenticationPrincipal UserDetails userDetails) {
        friendService.removeFriend(((UserPrincipal)userDetails).getId().toString(), friendId);
        return ResponseEntity.ok().build();
    }
}
