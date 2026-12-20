package com.brightideas.bright_ideas.controller;
import com.brightideas.bright_ideas.model.User;
import com.brightideas.bright_ideas.service.RegisterService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/auth") @CrossOrigin(origins="http://localhost:5173")
public class RegisterController {
 private final RegisterService service;
 public RegisterController(RegisterService service){this.service=service;}
 @PostMapping("/register") public ResponseEntity<?> register(@RequestBody User user){
  try {service.register(user);return ResponseEntity.ok("Compte créé avec succès. Vous pouvez vous connecter.");}
  catch(IllegalArgumentException e){return ResponseEntity.badRequest().body(e.getMessage());}
 }
}
