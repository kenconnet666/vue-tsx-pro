/** 组件总览：按侧栏的分类列出每个组件页，卡片上是名称与一句话说明；上面的搜索框按名称、中文名与说明筛 */
import { _component } from '@zerodep-dev/vue-tsx-pro-tsx';
import { css } from '@zerodep-dev/vue-tsx-pro-tsx/styles';
import {
  Badge,
  Card,
  Empty,
  Flex,
  Grid,
  H2,
  Link,
  SearchField,
  Small,
  Text,
  t,
} from '@zerodep-dev/vue-tsx-pro-ui';
import { DocPage } from '../site/DocPage';
import { sections, type NavPage } from '../site/nav';

const meta = {
  title: 'Components 组件总览',
  description: '按分类列出全部组件，每个一句话说明；按名称、中文名或用途筛选。',
};

const styles = css.create({
  section: { display: 'flex', flexDirection: 'column', gap: '_md' },
  // 整张卡片可点：标题链接的伪元素盖住卡片；悬停时边框加深
  card: {
    position: 'relative',
    height: '_full',
    transition: `border-color ${t.durations.md} ${t.easings.standard}`,
    borderColor: { default: null, _hover: '_borderStrong' },
  },
  link: { '::after': { content: '""', position: 'absolute', inset: 0 } },
  search: { width: '24rem', maxWidth: '100%' },
});

/** “Button 按钮” → 英文名与中文名 */
function splitTitle(title: string): { name: string; label: string } {
  const space = title.indexOf(' ');
  return space < 0
    ? { name: title, label: '' }
    : { name: title.slice(0, space), label: title.slice(space + 1) };
}

// 侧栏里组件以外的几组（指南、全栈、移动端）不列
const componentSections = () =>
  sections.filter((section) => section.pages.some((page) => page.path.startsWith('/components/')));

const matches = (page: NavPage, query: string) => {
  const text = `${page.title} ${page.description}`.toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word));
};

export default _component(() => {
  let query = _state('');

  return () => {
    const shown = componentSections()
      .map((section) => ({
        ...section,
        pages: section.pages.filter((page) => matches(page, query.trim())),
      }))
      .filter((section) => section.pages.length > 0);
    const total = componentSections().reduce((sum, section) => sum + section.pages.length, 0);
    return (
      <DocPage meta={meta} wide>
        <Flex direction="column" gap="xl">
          <Flex align="center" gap="md" wrap>
            <SearchField
              _value={query}
              delay={0}
              placeholder="按名称、中文名或用途筛选，如“日期”“tree”“拖动”"
              aria-label="筛选组件"
              propsRoot={{ sx: styles.search }}
            />
            <Small tone="muted" aria-live="polite">
              {query.trim()
                ? `找到 ${shown.reduce((sum, section) => sum + section.pages.length, 0)} 个`
                : `${componentSections().length} 类、${total} 个组件页`}
            </Small>
          </Flex>
          {shown.length === 0 && <Empty description="没有匹配的组件，换个说法试试" />}
          {shown.map((section) => (
            <section
              key={section.label}
              {...css.attrs(styles.section)}
              aria-labelledby={`components-${section.label}`}
            >
              <Flex align="center" gap="sm">
                <H2 id={`components-${section.label}`} size="lg">
                  {section.label}
                </H2>
                <Badge radius="full">{section.pages.length}</Badge>
              </Flex>
              <Grid minItemWidth="16rem" gap="md">
                {section.pages.map((page) => {
                  const { name, label } = splitTitle(page.title);
                  return (
                    <Card key={page.path} variant="outline" sx={styles.card}>
                      <Flex direction="column" gap="xs">
                        <Flex align="baseline" gap="xs" wrap>
                          <Link href={page.path} sx={styles.link}>
                            <Text weight="semibold">{name}</Text>
                          </Link>
                          <Small tone="muted">{label}</Small>
                        </Flex>
                        <Small tone="muted">{page.description}</Small>
                      </Flex>
                    </Card>
                  );
                })}
              </Grid>
            </section>
          ))}
        </Flex>
      </DocPage>
    );
  };
});
