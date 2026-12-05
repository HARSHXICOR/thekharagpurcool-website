import { classifyCaption, summarizeMedia } from './meta-graph';

describe('content pillars', () => {
  it.each([
    ['Pheli bar 125 Cc segment mai ... Raju Suzuki showroom', 'automobile'],
    ['Free Hotel Management Course at Learnet Institute', 'education'],
    ['NEET 2026 Results Celebration by Aakash Institute', 'education'],
    ['PWNSAT 2026 #pw #exam', 'education'],
    ['Students from Arka Jain University are landing jobs', 'education'],
    ['New Pulsar N160 at RK Bajaj Showroom', 'automobile'],
    ['Band ho ja bhai barish #weather', 'viral'],
    ['Best Veg Thali at Wonder Resort', 'restaurant'],
    ['Kharagpur walon, FREE UNLIMITED MOMOS?!', 'food'],
    ['Grand Opening of Fashion Avenue store', 'local'],
    ['Durga Puja 2024 Kharagpur', 'events'],
    ['kab khatam hoga barish 🥲 #viral', 'viral'],
    [null, 'viral'],
  ])('%s → %s', (caption, pillar) => {
    expect(classifyCaption(caption)).toBe(pillar);
  });

  it('totals reels and pillars across pages', async () => {
    const pages = [
      {
        data: [
          { id: '1', media_product_type: 'REELS', caption: 'momos', like_count: 10, comments_count: 1 },
          { id: '2', media_product_type: 'FEED', caption: 'just vibes', like_count: 5, comments_count: 0 },
        ],
        paging: { cursors: { after: 'a' }, next: 'next' },
      },
      { data: [{ id: '3', media_product_type: 'REELS', caption: 'pizza', like_count: 7, comments_count: 2 }] },
    ];
    let call = 0;
    const summary = await summarizeMedia(async () => pages[call++]);
    expect(summary.reelsCount).toBe(2);
    expect(summary.pillars.food).toEqual({ posts: 2, likes: 17, comments: 3 });
    expect(summary.pillars.viral).toEqual({ posts: 1, likes: 5, comments: 0 });
  });
});
