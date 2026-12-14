import { ArcadeGame } from '../_shared/arcade/ArcadeGame';
import { spec } from './spec';

export default function HungryHoleGame() {
  return <ArcadeGame spec={spec} maxHeight={0.74} />;
}
