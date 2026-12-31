import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import App from '../App.jsx';

function getResultsSummary() {
  return screen.getByText(
    (_, node) => node?.tagName === 'P' && node.classList.contains('results-summary')
  );
}

beforeAll(() => {
  window.scrollTo = vi.fn();
});

describe('App', () => {
  it('renders header, indexed count, filters, and first paginated page', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: /search indian companies/i })).toBeInTheDocument();
    expect(screen.getByText('600 companies indexed')).toBeInTheDocument();
    expect(getResultsSummary()).toHaveTextContent('Showing 1–20 of 600 companies');
    expect(screen.getAllByRole('article')).toHaveLength(20);
    expect(screen.getByRole('navigation', { name: /pagination/i })).toBeInTheDocument();
  });

  it('focuses the search bar when pressing the / keyboard shortcut', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByRole('searchbox');
    expect(input).not.toHaveFocus();

    await user.keyboard('/');
    expect(input).toHaveFocus();
  });

  it('shows old-name match indicator and formerly label when searching an old name', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('searchbox'), 'Everline Foods Pvt Ltd');

    await waitFor(() => {
      expect(screen.getByText('Quillon Agro India Private Limited')).toBeInTheDocument();
    });

    const renamedCard = screen
      .getByText('Quillon Agro India Private Limited')
      .closest('article');
    expect(within(renamedCard).getByText(/exact old name match/i)).toBeInTheDocument();
    expect(within(renamedCard).getByText(/everline foods pvt ltd/i)).toBeInTheDocument();
  });

  it('shows exact CIN match indicator and clears back to browse view', async () => {
    const user = userEvent.setup();
    render(<App />);

    const input = screen.getByRole('searchbox');
    await user.type(input, 'U91543WB1991PTC100411');

    await waitFor(() => {
      expect(getResultsSummary()).toHaveTextContent('Showing 1–1 of 1 match');
    });

    expect(screen.getByText(/exact cin match/i)).toBeInTheDocument();
    expect(screen.getByText('Quillon Agro India Private Limited')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear search/i }));

    await waitFor(() => {
      expect(getResultsSummary()).toHaveTextContent('Showing 1–20 of 600 companies');
    });
    expect(input).toHaveValue('');
  });

  it('supports fuzzy typo queries with match reason badge', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('searchbox'), 'Chandka Textils');

    await waitFor(() => {
      expect(screen.getAllByText(/fuzzy name match/i).length).toBeGreaterThan(0);
    });
  });

  it('filters by state and status, sorts by incorporation date, and resets filters', async () => {
    const user = userEvent.setup();
    render(<App />);

    const stateSelect = screen.getByLabelText(/^state$/i);
    const statusSelect = screen.getByLabelText(/^status$/i);
    const sortSelect = screen.getByLabelText(/sort by/i);

    await user.selectOptions(stateSelect, 'Maharashtra');
    await user.selectOptions(statusSelect, 'Active');

    expect(screen.getAllByRole('article').length).toBeGreaterThan(0);
    expect(getResultsSummary()).toHaveTextContent('filtered from 600');

    await user.selectOptions(sortSelect, 'incorporated_desc');
    expect(sortSelect).toHaveValue('incorporated_desc');

    const firstCard = screen.getAllByRole('article')[0];
    expect(within(firstCard).getByText('Maharashtra')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(stateSelect).toHaveValue('');
    expect(statusSelect).toHaveValue('');
    expect(sortSelect).toHaveValue('relevance');
    expect(getResultsSummary()).toHaveTextContent('Showing 1–20 of 600 companies');
  });

  it('navigates between pagination pages', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '2' }));
    expect(getResultsSummary()).toHaveTextContent('Showing 21–40 of 600 companies');
  });

  it('renders a helpful empty state with working example chips', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByRole('searchbox'), 'zzzzqqqqxxxx');

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /no companies found/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /U91543WB1991PTC100411/ }));

    await waitFor(() => {
      expect(screen.getByText('Quillon Agro India Private Limited')).toBeInTheDocument();
    });
  });
});
