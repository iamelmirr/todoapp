import { ntfyPayload, ntfyTopic, ntfyUrl } from '../../src/lib/ntfy';

describe('ntfy topics', () => {
  it('is stable for the same couple and person', () => {
    expect(ntfyTopic('c-123', 'azra')).toBe(ntfyTopic('c-123', 'azra'));
  });
  it('differs per person and per couple', () => {
    expect(ntfyTopic('c-123', 'azra')).not.toBe(ntfyTopic('c-123', 'elmo'));
    expect(ntfyTopic('c-123', 'azra')).not.toBe(ntfyTopic('c-124', 'azra'));
  });
  it('is long, url-safe and within ntfy limits', () => {
    const t = ntfyTopic('3f1c2d9e-7a1b-4f7e-9d2c-1a2b3c4d5e6f', 'elmo');
    expect(t).toMatch(/^nn-elmo-[a-z0-9]{28,}$/);
    expect(t.length).toBeLessThanOrEqual(64);
    expect(ntfyUrl(t)).toBe(`https://ntfy.sh/${t}`);
  });
  it('builds a high-priority payload that opens the app', () => {
    const p = ntfyPayload({ topic: 't', title: 'A', message: 'B' });
    expect(p).toMatchObject({ topic: 't', title: 'A', message: 'B', priority: 4, click: 'nasnamaz://' });
  });
});
