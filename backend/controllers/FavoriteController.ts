import { Request, Response } from 'express';
import favoriteRepository from '../repositories/FavoriteRepository';


export class FavoriteController {
  
  getFavoriteJobs = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;
      const favorites = await favoriteRepository.getFavoriteJobs(userId);

      res.json({ success: true, data: favorites });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

 
  addFavoriteJob = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;
      const { jobId } = req.params;
      const { notes } = req.body;

      const exists = await favoriteRepository.isFavoriteJob(userId, jobId);
      if (exists) {
        res.status(409).json({ success: false, error: 'Job is already in favorites' });
        return;
      }

      const favorite = await favoriteRepository.addFavoriteJob(userId, jobId, notes);
      res.status(201).json({ success: true, data: favorite });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

 
  removeFavoriteJob = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;
      const { jobId } = req.params;

      const exists = await favoriteRepository.isFavoriteJob(userId, jobId);
      if (!exists) {
        res.status(404).json({ success: false, error: 'Favorite job not found' });
        return;
      }

      await favoriteRepository.removeFavoriteJob(userId, jobId);
      res.json({ success: true, data: null });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  
  getFavoriteCandidates = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;
      const seekingOnly = req.query.seeking_only === 'true';
      const favorites = await favoriteRepository.getFavoriteCandidates(userId, seekingOnly);

      res.json({ success: true, data: favorites });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };

  addFavoriteCandidate = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;
      const { candidateId } = req.params;
      const { notes } = req.body;

      const exists = await favoriteRepository.isFavoriteCandidate(userId, candidateId);
      if (exists) {
        res.status(409).json({ success: false, error: 'Candidate is already in favorites' });
        return;
      }

      const favorite = await favoriteRepository.addFavoriteCandidate(userId, candidateId, notes);
      res.status(201).json({ success: true, data: favorite });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };


  removeFavoriteCandidate = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = (req as any).user.id;
      const { candidateId } = req.params;

      const exists = await favoriteRepository.isFavoriteCandidate(userId, candidateId);
      if (!exists) {
        res.status(404).json({ success: false, error: 'Favorite candidate not found' });
        return;
      }

      await favoriteRepository.removeFavoriteCandidate(userId, candidateId);
      res.json({ success: true, data: null });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  };
}

export default new FavoriteController();
