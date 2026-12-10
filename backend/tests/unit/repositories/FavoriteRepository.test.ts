import { FavoriteRepository } from '../../../repositories/FavoriteRepository';
import { Favorite } from '../../../models/Favorite';

describe('FavoriteRepository.getFavoriteCandidates', () => {
  it('filters recruiter candidate favorites to active job seekers when requested', async () => {
    const repository = new FavoriteRepository();
    const findAll = jest.spyOn(repository, 'findAll').mockResolvedValue([] as Favorite[]);

    await repository.getFavoriteCandidates('recruiter-id', true);

    expect(findAll).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ user_id: 'recruiter-id' }),
      include: expect.arrayContaining([
        expect.objectContaining({
          as: 'candidate',
          where: { employment_status: 'seeking' },
          required: true
        })
      ])
    }));
  });
});
