import { sniffImageType } from './blog-images';

const pad = (b: number[]) => Buffer.concat([Buffer.from(b), Buffer.alloc(16)]);

describe('sniffImageType', () => {
  it('recognises jpeg, png, webp and gif', () => {
    expect(sniffImageType(pad([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(sniffImageType(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe('image/png');
    expect(sniffImageType(Buffer.concat([Buffer.from('RIFF0000WEBPVP8 '), Buffer.alloc(8)]))).toBe('image/webp');
    expect(sniffImageType(pad([...Buffer.from('GIF89a')]))).toBe('image/gif');
  });

  it('refuses anything else, including SVG and HTML', () => {
    expect(sniffImageType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'))).toBeNull();
    expect(sniffImageType(Buffer.from('<html><script>alert(1)</script></html>'))).toBeNull();
    expect(sniffImageType(Buffer.from('tiny'))).toBeNull();
  });
});
