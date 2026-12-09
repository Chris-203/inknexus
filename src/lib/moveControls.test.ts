import { dropSpot } from './moveControls';

describe('dropSpot', () => {
  it('snaps to the edge nearer the finger', () => {
    expect(dropSpot({ left: false, y: 0 }, 0, 500, 100, 390).left).toBe(true);
    expect(dropSpot({ left: true, y: 0 }, 0, 500, 300, 390).left).toBe(false);
  });
  it('moves down by the share of the room the finger moved', () => {
    expect(dropSpot({ left: false, y: 0 }, 250, 500, 300, 390).y).toBe(0.5);
    expect(dropSpot({ left: false, y: 0.5 }, -125, 500, 300, 390).y).toBe(0.25);
  });
  it('stays between the top and the bottom of the room', () => {
    expect(dropSpot({ left: false, y: 0.5 }, -900, 500, 300, 390).y).toBe(0);
    expect(dropSpot({ left: false, y: 0.5 }, 900, 500, 300, 390).y).toBe(1);
  });
  it('stays at the top when there is no room to move down', () => {
    expect(dropSpot({ left: false, y: 0.5 }, 100, 0, 300, 390).y).toBe(0);
  });
});
