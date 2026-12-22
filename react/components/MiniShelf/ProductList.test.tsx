import React from 'react'
import { IntlProvider } from 'react-intl'
import { render } from '@testing-library/react'

import { MiniShelfProductList } from './ProductList'

jest.mock(
  'vtex.product-summary/ProductSummaryListWithoutQuery',
  () => {
    return function ProductSummaryListMock({
      products,
      ProductSummary,
    }: {
      products: Array<Record<string, unknown>>
      ProductSummary: React.ComponentType<{ product: Record<string, unknown> }>
    }) {
      return (
        <>
          {products.map((product) => (
            <ProductSummary
              key={product.productId as string}
              product={product}
            />
          ))}
        </>
      )
    }
  },
  { virtual: true }
)

jest.mock(
  'vtex.render-runtime',
  () => ({
    ExtensionPoint: () => (
      <div className="vtex-flex-layout-0-x-flexCol--rec-mini-shelf-action">
        <button type="button">+</button>
      </div>
    ),
    useTreePath: () => ({ treePath: 'test' }),
  }),
  { virtual: true }
)

jest.mock('./styles.css', () => ({}))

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

describe('MiniShelfProductList', () => {
  it.each([
    ['en', 'Add Straw Hat to cart'],
    ['es', 'Agregar Straw Hat al carrito'],
    ['pt', 'Adicionar Straw Hat ao carrinho'],
  ])(
    'gives each add button a product-specific accessible name (%s)',
    (locale, label) => {
      const { getByRole } = renderWithIntl(
        <MiniShelfProductList
          products={[
            {
              productId: '1',
              productName: 'Straw Hat',
              items: [{ itemId: 'sku-1' }],
            },
          ]}
        />,
        locale
      )

      expect(getByRole('button').getAttribute('aria-label')).toBe(label)
    }
  )
})
