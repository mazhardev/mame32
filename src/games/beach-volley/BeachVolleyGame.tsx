import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function BeachVolleyGame() {
  return <CampaignGame gameId="beach-volley" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.8} />;
}
