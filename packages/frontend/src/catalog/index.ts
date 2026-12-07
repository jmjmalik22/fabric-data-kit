import generated from './catalog.generated.json';
import curated from './catalog.curated.json';
import kitConfig from '../../../../kit.config.json';
import { mergeCatalog } from './merge';
import type { Catalog, Curated, Generated, HideRules } from './types';

export const catalog: Catalog = mergeCatalog(generated as unknown as Generated, curated as unknown as Curated, {
  exact: [],
  contains: [],
  startsWith: [],
  ...(kitConfig.hide as Partial<HideRules>),
});
