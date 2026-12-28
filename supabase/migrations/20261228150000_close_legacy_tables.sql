-- The tables of the first version are kept for their data, but nothing reads
-- them from the browser any more. Their old policies let anyone holding the
-- public key read, change and delete every row, so take the grants away.
revoke all on table
  public.agents,
  public.descriptions,
  public.games,
  public.model_stats,
  public.player_stats,
  public.votes
from anon, authenticated;
