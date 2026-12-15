import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function KnotUndoGame() {
  return <CampaignGame gameId="knot-undo" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
