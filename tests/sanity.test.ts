describe("sanity", () => {
  it("runs jest with ts-jest", () => {
    const sum: number = 1 + 1;
    expect(sum).toBe(2);
  });
});
