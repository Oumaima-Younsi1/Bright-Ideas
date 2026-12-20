package com.brightideas.bright_ideas.config;

import org.springframework.data.mongodb.core.convert.DefaultMongoTypeMapper;
import org.springframework.data.mongodb.core.convert.MappingMongoConverter;
import org.springframework.stereotype.Component;

/**
 * Désactive le champ technique "_class" que Spring Data ajoute dans les documents MongoDB.
 * Il contenait l'ancien nom complet des classes (ex. ...bright_ideas.Model.User) : les
 * documents déjà enregistrés restent donc lisibles malgré le renommage des packages.
 */
@Component
public class MongoConfig {

    public MongoConfig(MappingMongoConverter converter) {
        converter.setTypeMapper(new DefaultMongoTypeMapper(null));
    }
}
