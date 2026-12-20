package com.brightideas.bright_ideas.model;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
@Document(collection="ideas")
public class Idea {
 @Id private String id; private String title,category,description,image,authorId,authorName,authorKey;
 private Instant updatedAt;
 private Instant createdAt=Instant.now(); private List<String> likedBy=new ArrayList<>(),savedBy=new ArrayList<>();
 public Idea() {}
 public String getId(){return id;} public void setId(String v){id=v;}
 public String getTitle(){return title;} public void setTitle(String v){title=v;}
 public String getCategory(){return category;} public void setCategory(String v){category=v;}
 public String getDescription(){return description;} public void setDescription(String v){description=v;}
 public String getImage(){return image;} public void setImage(String v){image=v;}
 public String getAuthorId(){return authorId;} public void setAuthorId(String v){authorId=v;}
 public String getAuthorName(){return authorName;} public void setAuthorName(String v){authorName=v;}
 public String getAuthorKey(){return authorKey;} public void setAuthorKey(String v){authorKey=v;}
 public Instant getUpdatedAt(){return updatedAt;} public void setUpdatedAt(Instant v){updatedAt=v;}
 public Instant getCreatedAt(){return createdAt;} public void setCreatedAt(Instant v){createdAt=v;}
 public List<String> getLikedBy(){return likedBy;} public void setLikedBy(List<String> v){likedBy=v;}
 public List<String> getSavedBy(){return savedBy;} public void setSavedBy(List<String> v){savedBy=v;}
}
