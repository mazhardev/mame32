import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function PairLinkGame() {
  return <CampaignGame gameId="pair-link" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
