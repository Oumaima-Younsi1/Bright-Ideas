package com.brightideas.bright_ideas.service;
import com.brightideas.bright_ideas.model.User;
import com.brightideas.bright_ideas.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
@Service
public class RegisterService {
 private final UserRepository users; private final PasswordEncoder encoder;
 public RegisterService(UserRepository users,PasswordEncoder encoder){this.users=users;this.encoder=encoder;}
 public User register(User u){
  if(u.getName()==null||u.getName().isBlank()||u.getAlias()==null||u.getAlias().isBlank()||u.getEmail()==null||u.getEmail().isBlank()) throw new IllegalArgumentException("Tous les champs sont obligatoires.");
  if(u.getPassword()==null||u.getPassword().length()<8) throw new IllegalArgumentException("Le mot de passe doit contenir au moins 8 caractères.");
  u.setEmail(u.getEmail().trim().toLowerCase());
  if(users.findByEmail(u.getEmail()).isPresent()) throw new IllegalArgumentException("Cette adresse email est déjà utilisée.");
  u.setPassword(encoder.encode(u.getPassword())); return users.save(u);
 }
}
