import React from 'react'
import { IntlProvider } from 'react-intl'
import { render, fireEvent } from '@testing-library/react'

import MiniShelf from './index'

jest.mock(
  'vtex.render-runtime',
  () => ({
    ExtensionPoint: ({ id }: { id: string }) => <div data-testid={id} />,
    useRuntime: () => ({ account: 'test' }),
  }),
  { virtual: true }
)

jest.mock(
  'vtex.css-handles',
  () => ({
    useCssHandles: (handles: string[]) =>
      handles.reduce((acc: Record<string, string>, handle) => {
        acc[handle] = handle

        return acc
      }, {}),
  }),
  { virtual: true }
)

jest.mock('./ProductList', () => ({
  MiniShelfProductList: () => <div data-testid="mini-shelf-product-list" />,
}))

jest.mock('./styles.css', () => ({}))

jest.mock('../../utils/user', () => ({
  getCookie: () => 'cookie',
  startSession: jest.fn(),
}))

const baseProps = {
  userId: 'user',
  correlationId: 'correlation',
  campaignId: 'campaign',
  displayTitle: true,
  title: 'You might also like',
  products: [{ productId: '1' }, { productId: '2' }] as any,
}

// Not a regular import: the IO builder type-checks the tests, and it can't
// resolve files outside of the react folder.
const renderWithIntl = (node: React.ReactElement, locale = 'en') =>
  render(
    // Not JSX: the builder's React types reject children on IntlProvider.
    React.createElement(
      IntlProvider,
      {
        locale,
        messages: jest.requireActual(`../../../messages/${locale}.json`),
      },
      node
    )
  )

describe('MiniShelf', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
  })

  it('starts expanded and renders the product list', () => {
    const { getByTestId, getByRole } = renderWithIntl(
      <MiniShelf {...baseProps} />
    )

    expect(getByTestId('mini-shelf-product-list')).toBeTruthy()
    expect(getByRole('button').getAttribute('aria-expanded')).toBe('true')
  })

  it('collapses to the title bar and expands again on toggle', () => {
    const { queryByTestId, getByRole, getByText } = renderWithIntl(
      <MiniShelf {...baseProps} />
    )

    fireEvent.click(getByRole('button'))

    expect(queryByTestId('mini-shelf-product-list')).toBeNull()
    expect(getByText('You might also like')).toBeTruthy()
    expect(getByRole('button').getAttribute('aria-expanded')).toBe('false')

    fireEvent.click(getByRole('button'))

    expect(queryByTestId('mini-shelf-product-list')).toBeTruthy()
  })

  it.each([
    ['en', 'Collapse recommendations', 'Expand recommendations'],
    ['es', 'Contraer recomendaciones', 'Expandir recomendaciones'],
    ['pt', 'Recolher recomendações', 'Expandir recomendações'],
  ])('translates the toggle label (%s)', (locale, collapse, expand) => {
    const { getByRole } = renderWithIntl(<MiniShelf {...baseProps} />, locale)

    expect(getByRole('button').getAttribute('aria-label')).toBe(collapse)

    fireEvent.click(getByRole('button'))

    expect(getByRole('button').getAttribute('aria-label')).toBe(expand)
  })

  it('keeps the collapsed state when remounted in the same session', () => {
    const firstRender = renderWithIntl(<MiniShelf {...baseProps} />)

    fireEvent.click(firstRender.getByRole('button'))
    firstRender.unmount()

    const secondRender = renderWithIntl(<MiniShelf {...baseProps} />)

    expect(secondRender.queryByTestId('mini-shelf-product-list')).toBeNull()
    expect(secondRender.getByRole('button').getAttribute('aria-expanded')).toBe(
      'false'
    )
  })

  it('adds tracking attributes when correlation data is present', () => {
    const { container } = renderWithIntl(<MiniShelf {...baseProps} />)
    const root = container.firstChild as HTMLElement

    expect(root.getAttribute('data-af-campaign-id')).toBe('campaign')
    expect(root.getAttribute('data-af-products')).toBe('1, 2')
  })
})
