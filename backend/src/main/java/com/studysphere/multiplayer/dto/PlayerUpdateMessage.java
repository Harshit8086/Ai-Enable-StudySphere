package com.studysphere.multiplayer.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlayerUpdateMessage {
    private String roomId;
    private Long playerId;
    private String playerName;
    private String eventType;
    private int currentPlayers;
}
