import { Track } from '../data/musicCatalog';
import { catalogService } from './catalogService';

export class SearchService {
  async trending(): Promise<Track[]> {
    return catalogService.list();
  }

  async search(query: string): Promise<Track[]> {
    const q = query.trim();
    if (!q) return [];
    return catalogService.search(q);
  }
}

export const searchService = new SearchService();
