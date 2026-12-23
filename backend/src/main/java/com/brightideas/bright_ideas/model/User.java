package com.brightideas.bright_ideas.model;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "users")
public class User {

    @Id
    private String id;

    private String name;
    private String alias;
    private String email;
    private String password;

    // Ajouté pour l'espace admin : un utilisateur bloqué ne peut plus se connecter
    private boolean blocked = false;

    // Profil public (page « Mon profil »)
    private String jobRole;
    private String bio;
    private String about;
    private String avatar;
    private String banner;

    // Liste d'amis (emails en minuscules) : l'amitié est réciproque
    private List<String> friends = new ArrayList<>();

    // Invitations d'amis reçues (emails des expéditeurs), en attente de réponse
    private List<String> friendRequests = new ArrayList<>();

    public List<String> getFriendRequests() {
        return friendRequests == null ? new ArrayList<>() : friendRequests;
    }

    public void setFriendRequests(List<String> friendRequests) {
        this.friendRequests = friendRequests;
    }

    // Dernière connexion / déconnexion, enregistrées dans MongoDB
    private Instant lastLoginAt;
    private Instant lastLogoutAt;

    // Constructeur vide
    public User() {
    }

    // Getters et Setters
    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getAlias() {
        return alias;
    }

    public void setAlias(String alias) {
        this.alias = alias;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public boolean isBlocked() {
        return blocked;
    }

    public void setBlocked(boolean blocked) {
        this.blocked = blocked;
    }

    public String getJobRole() {
        return jobRole;
    }

    public void setJobRole(String jobRole) {
        this.jobRole = jobRole;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    public String getAbout() {
        return about;
    }

    public void setAbout(String about) {
        this.about = about;
    }

    public String getAvatar() {
        return avatar;
    }

    public void setAvatar(String avatar) {
        this.avatar = avatar;
    }

    public String getBanner() {
        return banner;
    }

    public void setBanner(String banner) {
        this.banner = banner;
    }

    public List<String> getFriends() {
        return friends == null ? new ArrayList<>() : friends;
    }

    public void setFriends(List<String> friends) {
        this.friends = friends;
    }

    public Instant getLastLoginAt() {
        return lastLoginAt;
    }

    public void setLastLoginAt(Instant lastLoginAt) {
        this.lastLoginAt = lastLoginAt;
    }

    public Instant getLastLogoutAt() {
        return lastLogoutAt;
    }

    public void setLastLogoutAt(Instant lastLogoutAt) {
        this.lastLogoutAt = lastLogoutAt;
    }
}
