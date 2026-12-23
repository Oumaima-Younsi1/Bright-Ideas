package com.brightideas.bright_ideas.dto;

/**
 * action : "SUPPRIMER" (supprimer le contenu signalé) ou "IGNORER" (rejeter le signalement)
 */
public record TreatReportRequest(String action, String note) {
}
