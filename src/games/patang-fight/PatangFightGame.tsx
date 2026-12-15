import { CampaignGame } from '../_shared/platform/CampaignGame';
import { describe, makeSpec, starts } from './spec';

export default function PatangFightGame() {
  return <CampaignGame gameId="patang-fight" makeSpec={makeSpec} starts={starts} describe={describe} maxHeight={0.86} />;
}
