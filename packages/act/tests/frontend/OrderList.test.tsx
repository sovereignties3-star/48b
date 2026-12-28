import { render, screen } from '@testing-library/react';
import OrderList from '../../src/components/OrderList';

describe('OrderList Component', () => {
  const mockOrders = [
    {
      id: '1',
      title: 'Executive Order 1',
      description: 'This is the first executive order.',
      date: '2023-01-01',
      url: '/executive-orders/1',
    },
    {
      id: '2',
      title: 'Executive Order 2',
      description: 'This is the second executive order.',
      date: '2023-01-15',
      url: '/executive-orders/2',
    },
  ];

  test('renders a list of executive orders', () => {
    render(<OrderList orders={mockOrders} />);

    expect(screen.getByText('Executive Order 1')).toBeInTheDocument();
    expect(screen.getByText('This is the first executive order.')).toBeInTheDocument();
    expect(screen.getByText('2023-01-01')).toBeInTheDocument();

    expect(screen.getByText('Executive Order 2')).toBeInTheDocument();
    expect(screen.getByText('This is the second executive order.')).toBeInTheDocument();
    expect(screen.getByText('2023-01-15')).toBeInTheDocument();
  });

  test('renders a message when there are no orders', () => {
    render(<OrderList orders={[]} />);

    expect(screen.getByText('No executive orders found.')).toBeInTheDocument();
  });

  test('renders links for each order', () => {
    render(<OrderList orders={mockOrders} />);

    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(mockOrders.length);

    mockOrders.forEach((order) => {
      const linkElement = screen.getByText(order.title);
      expect(linkElement).toBeInTheDocument();
      expect(linkElement).toHaveAttribute('href', order.url);
    });
  });

  test('renders order details correctly', () => {
    render(<OrderList orders={mockOrders} />);

    mockOrders.forEach((order) => {
      expect(screen.getByText(order.title)).toBeInTheDocument();
      expect(screen.getByText(order.description)).toBeInTheDocument();
      expect(screen.getByText(order.date)).toBeInTheDocument();
    });
  });
});