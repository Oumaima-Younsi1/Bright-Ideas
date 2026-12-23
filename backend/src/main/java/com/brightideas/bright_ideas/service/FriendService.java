package com.brightideas.bright_ideas.service;

import com.brightideas.bright_ideas.dto.ProfileDto;
import com.brightideas.bright_ideas.model.User;
import com.brightideas.bright_ideas.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;

/** Liste d'amis : l'ajout et le retrait sont réciproques et enregistrés dans MongoDB. */
@Service
public class FriendService {

    private final UserRepository users;

    private final NotificationService notifications;

    public FriendService(UserRepository users, NotificationService notifications) {
        this.users = users;
        this.notifications = notifications;
    }

    /** Mes amis. */
    public List<ProfileDto> friends(User me) {
        List<String> keys = normalizedFriends(me);
        return users.findAll().stream()
                .filter(u -> keys.contains(key(u)))
                .map(this::toProfile)
                .toList();
    }

    /** Les autres utilisateurs que je peux ajouter (ni moi, ni mes amis, ni les comptes bloqués). */
    public List<ProfileDto> suggestions(User me) {
        List<String> keys = normalizedFriends(me);
        return users.findAll().stream()
                .filter(u -> !key(u).equals(key(me)) && !keys.contains(key(u)) && !u.isBlocked())
                .map(this::toProfile)
                .toList();
    }

    private List<String> normalizedFriends(User me) {
        return me.getFriends().stream()
                .filter(e -> e != null && !e.isBlank())
                .map(e -> e.trim().toLowerCase())
                .toList();
    }

    public List<ProfileDto> add(User me, String email) {
        User other = find(email);
        if (key(other).equals(key(me))) {
            throw new IllegalArgumentException("Vous ne pouvez pas vous ajouter vous-même.");
        }
        if (normalizedFriends(me).contains(key(other))) return friends(me);
        // l'autre m'a déjà invité : on accepte directement
        if (me.getFriendRequests().contains(key(other))) return accept(me, email);
        List<String> pending = new ArrayList<>(other.getFriendRequests());
        if (!pending.contains(key(me))) {
            pending.add(key(me));
            other.setFriendRequests(pending);
            users.save(other);
            notifications.notifyUser(me, key(other), "friend_request", null, null, "");
        }
        return friends(me);
    }

    public List<ProfileDto> accept(User me, String email) {
        User other = find(email);
        if (!me.getFriendRequests().contains(key(other))) {
            throw new NoSuchElementException("Invitation introuvable.");
        }
        link(me, key(other));
        link(other, key(me));
        dropRequest(me, key(other));
        dropRequest(other, key(me));
        users.save(me);
        users.save(other);
        notifications.removeBetween(key(me), key(other), "friend_request");
        notifications.notifyUser(me, key(other), "friend_accept", null, null, "");
        return friends(me);
    }

    public List<ProfileDto> refuse(User me, String email) {
        User other = find(email);
        dropRequest(me, key(other));
        users.save(me);
        notifications.removeBetween(key(me), key(other), "friend_request");
        return friends(me);
    }

    /** Invitations reçues en attente. */
    public List<ProfileDto> requests(User me) {
        return users.findAll().stream()
                .filter(u -> me.getFriendRequests().contains(key(u)))
                .map(this::toProfile)
                .toList();
    }

    /** Emails des personnes à qui j'ai envoyé une invitation encore en attente. */
    public List<String> sent(User me) {
        return users.findAll().stream()
                .filter(u -> u.getFriendRequests().contains(key(me)))
                .map(this::key)
                .toList();
    }

    private void dropRequest(User user, String otherKey) {
        List<String> list = new ArrayList<>(user.getFriendRequests());
        list.remove(otherKey);
        user.setFriendRequests(list);
    }

    public List<ProfileDto> remove(User me, String email) {
        User other = find(email);
        unlink(me, key(other));
        unlink(other, key(me));
        users.save(me);
        users.save(other);
        return friends(me);
    }

    /* ---------- utilitaires ---------- */

    private User find(String email) {
        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException("Utilisateur manquant.");
        }
        return users.findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new NoSuchElementException("Utilisateur introuvable."));
    }

    private void link(User user, String otherKey) {
        List<String> list = new ArrayList<>(user.getFriends());
        if (!list.contains(otherKey)) list.add(otherKey);
        user.setFriends(list);
    }

    private void unlink(User user, String otherKey) {
        List<String> list = new ArrayList<>(user.getFriends());
        list.remove(otherKey);
        user.setFriends(list);
    }

    private String key(User u) {
        return u.getEmail().trim().toLowerCase();
    }

    private ProfileDto toProfile(User u) {
        return new ProfileDto(u.getEmail(), u.getName(), u.getAlias(), u.getJobRole(),
                u.getBio(), u.getAbout(), u.getAvatar(), null);
    }
}
