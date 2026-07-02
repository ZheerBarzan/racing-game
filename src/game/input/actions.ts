export type RacingInput = {
  left: boolean;
  right: boolean;
  accelerate: boolean;
  brake: boolean;
  restart: boolean;
};

export function createEmptyInput(): RacingInput {
  return {
    left: false,
    right: false,
    accelerate: false,
    brake: false,
    restart: false,
  };
}
