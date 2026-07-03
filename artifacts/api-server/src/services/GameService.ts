import { gameRepository } from "../repositories/GameRepository";
import type { Game } from "@workspace/db";

export class GameService {
  async getById(id: string): Promise<Game | null> {
    return gameRepository.findById(id);
  }

  async getAll(): Promise<Game[]> {
    return gameRepository.findAll();
  }

  async getAllActive(): Promise<Game[]> {
    return gameRepository.findAllActive();
  }
}

export const gameService = new GameService();
