// Only the newest read for the active identity may publish data or an error.
// Invalidation also covers component unmount and an identity switch in flight.
export class LatestSessionRead {
  private generation = 0;
  invalidate() { this.generation++; }
  async run<T>(read: () => Promise<T>): Promise<T | undefined> {
    const generation = ++this.generation;
    try {
      const result = await read();
      return generation === this.generation ? result : undefined;
    } catch (error) {
      if (generation === this.generation) throw error;
      return undefined;
    }
  }
}
