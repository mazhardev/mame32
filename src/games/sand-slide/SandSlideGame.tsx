import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function SandSlideGame() {
  return <CampaignGame gameId="sand-slide" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
