import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function ShieldSketchGame() {
  return <CampaignGame gameId="shield-sketch" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
