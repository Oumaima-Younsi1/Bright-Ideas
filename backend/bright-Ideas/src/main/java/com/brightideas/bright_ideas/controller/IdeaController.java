package com.brightideas.bright_ideas.controller;
import com.brightideas.bright_ideas.model.Idea;
import com.brightideas.bright_ideas.repository.IdeaRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController
@RequestMapping("/api/ideas")
@CrossOrigin(origins="http://localhost:5173")
public class IdeaController {
 private final IdeaRepository ideas;
 public IdeaController(IdeaRepository ideas){this.ideas=ideas;}
 @GetMapping public List<Idea> all(){return ideas.findAllByOrderByCreatedAtDesc();}
 @GetMapping("/{id}") public ResponseEntity<Idea> one(@PathVariable String id){return ideas.findById(id).map(ResponseEntity::ok).orElse(ResponseEntity.notFound().build());}
 @PostMapping public ResponseEntity<?> create(@RequestBody Idea idea){
  if(idea.getTitle()==null||idea.getTitle().isBlank()||idea.getDescription()==null||idea.getDescription().isBlank()) return ResponseEntity.badRequest().body("Le titre et la description sont obligatoires.");
  idea.setId(null); return ResponseEntity.ok(ideas.save(idea));
 }
 @PutMapping("/{id}") public ResponseEntity<?> update(@PathVariable String id,@RequestBody Idea data){
  return ideas.findById(id).map(old->{old.setTitle(data.getTitle());old.setCategory(data.getCategory());old.setDescription(data.getDescription());old.setImage(data.getImage());return ResponseEntity.ok(ideas.save(old));}).orElse(ResponseEntity.notFound().build());
 }
 @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable String id){
  if(!ideas.existsById(id)) return ResponseEntity.notFound().build(); ideas.deleteById(id); return ResponseEntity.noContent().build();
 }
}
