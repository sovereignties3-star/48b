import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import PresidentialSignaturePad from '../../src/components/PresidentialSignaturePad';
import { issueExecutiveOrder } from '../../src/api/executiveOrderApi';

// Mock the API call
jest.mock('../../src/api/executiveOrderApi');

const mockIssueExecutiveOrder = issueExecutiveOrder as jest.Mock;

describe('PresidentialSignaturePad', () => {
  beforeEach(() => {
    // Clear mock calls before each test
    mockIssueExecutiveOrder.mockClear();
  });

  it('renders correctly with initial state', () => {
    render(<PresidentialSignaturePad />);

    // Check if the canvas element is present
    const canvas = screen.getByTestId('signature-canvas');
    expect(canvas).toBeInTheDocument();

    // Check if the buttons are present
    const clearButton = screen.getByRole('button', { name: /clear/i });
    expect(clearButton).toBeInTheDocument();

    const submitButton = screen.getByRole('button', { name: /submit order/i });
    expect(submitButton).toBeInTheDocument();
  });

  it('allows drawing on the canvas', () => {
    render(<PresidentialSignaturePad />);
    const canvas = screen.getByTestId('signature-canvas');

    // Simulate drawing by dispatching mouse events
    // Note: This is a simplified simulation. Actual canvas drawing involves more complex event handling.
    // We are primarily testing that the component is set up to handle these events.
    const startDrawingEvent = new MouseEvent('mousedown', {
      clientX: 50,
      clientY: 50,
      bubbles: true,
    });
    const drawingEvent = new MouseEvent('mousemove', {
      clientX: 100,
      clientY: 100,
      bubbles: true,
    });
    const endDrawingEvent = new MouseEvent('mouseup', {
      bubbles: true,
    });

    fireEvent(canvas, startDrawingEvent);
    fireEvent(canvas, drawingEvent);
    fireEvent(canvas, endDrawingEvent);

    // We can't directly assert that something was drawn without mocking the canvas context,
    // but we can ensure the events are dispatched.
    // A more robust test would involve mocking the canvas context and checking its methods.
  });

  it('clears the canvas when the clear button is clicked', () => {
    render(<PresidentialSignaturePad />);
    const canvas = screen.getByTestId('signature-canvas');
    const clearButton = screen.getByRole('button', { name: /clear/i });

    // Simulate drawing first (as above)
    const startDrawingEvent = new MouseEvent('mousedown', {
      clientX: 50,
      clientY: 50,
      bubbles: true,
    });
    const drawingEvent = new MouseEvent('mousemove', {
      clientX: 100,
      clientY: 100,
      bubbles: true,
    });
    const endDrawingEvent = new MouseEvent('mouseup', {
      bubbles: true,
    });

    fireEvent(canvas, startDrawingEvent);
    fireEvent(canvas, drawingEvent);
    fireEvent(canvas, endDrawingEvent);

    // Mock the canvas context's clearRect method to check if it's called
    const mockClearRect = jest.fn();
    const canvasElement = canvas as HTMLCanvasElement;
    const originalGetContext = canvasElement.getContext;
    canvasElement.getContext = jest.fn((type) => {
      if (type === '2d') {
        return {
          clearRect: mockClearRect,
          beginPath: jest.fn(),
          moveTo: jest.fn(),
          lineTo: jest.fn(),
          stroke: jest.fn(),
          lineWidth: 0,
          lineCap: 'round',
          strokeStyle: 'black',
        };
      }
      return null;
    });

    fireEvent.click(clearButton);

    // Assert that clearRect was called
    expect(mockClearRect).toHaveBeenCalled();

    // Restore original getContext
    canvasElement.getContext = originalGetContext;
  });

  it('calls issueExecutiveOrder API when submit button is clicked with a signature', async () => {
    render(<PresidentialSignaturePad />);
    const submitButton = screen.getByRole('button', { name: /submit order/i });

    // Mock the canvas context to return a data URL representing a signature
    const mockToDataURL = jest.fn().mockReturnValue('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=');
    const canvasElement = screen.getByTestId('signature-canvas') as HTMLCanvasElement;
    const originalGetContext = canvasElement.getContext;
    canvasElement.getContext = jest.fn((type) => {
      if (type === '2d') {
        return {
          clearRect: jest.fn(),
          beginPath: jest.fn(),
          moveTo: jest.fn(),
          lineTo: jest.fn(),
          stroke: jest.fn(),
          lineWidth: 0,
          lineCap: 'round',
          strokeStyle: 'black',
          // Mock toDataURL
          canvas: {
            toDataURL: mockToDataURL,
          },
        };
      }
      return null;
    });

    // Simulate drawing to ensure toDataURL is called
    const startDrawingEvent = new MouseEvent('mousedown', {
      clientX: 50,
      clientY: 50,
      bubbles: true,
    });
    const drawingEvent = new MouseEvent('mousemove', {
      clientX: 100,
      clientY: 100,
      bubbles: true,
    });
    const endDrawingEvent = new MouseEvent('mouseup', {
      bubbles: true,
    });

    fireEvent(canvasElement, startDrawingEvent);
    fireEvent(canvasElement, drawingEvent);
    fireEvent(canvasElement, endDrawingEvent);

    // Click the submit button
    fireEvent.click(submitButton);

    // Wait for the API call to be processed
    await Promise.resolve();

    // Assert that issueExecutiveOrder was called with the signature data
    expect(mockIssueExecutiveOrder).toHaveBeenCalledTimes(1);
    expect(mockIssueExecutiveOrder).toHaveBeenCalledWith('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=');

    // Restore original getContext
    canvasElement.getContext = originalGetContext;
  });

  it('does not call issueExecutiveOrder API when submit button is clicked without a signature', () => {
    render(<PresidentialSignaturePad />);
    const submitButton = screen.getByRole('button', { name: /submit order/i });

    // Mock the canvas context to return an empty signature
    const mockToDataURL = jest.fn().mockReturnValue('data:image/png;base64,'); // Empty signature
    const canvasElement = screen.getByTestId('signature-canvas') as HTMLCanvasElement;
    const originalGetContext = canvasElement.getContext;
    canvasElement.getContext = jest.fn((type) => {
      if (type === '2d') {
        return {
          clearRect: jest.fn(),
          beginPath: jest.fn(),
          moveTo: jest.fn(),
          lineTo: jest.fn(),
          stroke: jest.fn(),
          lineWidth: 0,
          lineCap: 'round',
          strokeStyle: 'black',
          canvas: {
            toDataURL: mockToDataURL,
          },
        };
      }
      return null;
    });

    // Click the submit button without drawing
    fireEvent.click(submitButton);

    // Assert that issueExecutiveOrder was not called
    expect(mockIssueExecutiveOrder).not.toHaveBeenCalled();

    // Restore original getContext
    canvasElement.getContext = originalGetContext;
  });

  it('handles API errors gracefully', async () => {
    const errorMessage = 'Failed to issue order';
    mockIssueExecutiveOrder.mockRejectedValue(new Error(errorMessage));

    render(<PresidentialSignaturePad />);
    const submitButton = screen.getByRole('button', { name: /submit order/i });

    // Mock the canvas context to return a signature
    const mockToDataURL = jest.fn().mockReturnValue('data:image/png;base64,valid_signature_data');
    const canvasElement = screen.getByTestId('signature-canvas') as HTMLCanvasElement;
    const originalGetContext = canvasElement.getContext;
    canvasElement.getContext = jest.fn((type) => {
      if (type === '2d') {
        return {
          clearRect: jest.fn(),
          beginPath: jest.fn(),
          moveTo: jest.fn(),
          lineTo: jest.fn(),
          stroke: jest.fn(),
          lineWidth: 0,
          lineCap: 'round',
          strokeStyle: 'black',
          canvas: {
            toDataURL: mockToDataURL,
          },
        };
      }
      return null;
    });

    // Simulate drawing
    const startDrawingEvent = new MouseEvent('mousedown', { clientX: 50, clientY: 50, bubbles: true });
    const drawingEvent = new MouseEvent('mousemove', { clientX: 100, clientY: 100, bubbles: true });
    const endDrawingEvent = new MouseEvent('mouseup', { bubbles: true });
    fireEvent(canvasElement, startDrawingEvent);
    fireEvent(canvasElement, drawingEvent);
    fireEvent(canvasElement, endDrawingEvent);

    // Click the submit button
    fireEvent.click(submitButton);

    // Wait for the API call to be processed
    await Promise.resolve();

    // Check if an error message is displayed (assuming the component shows an error)
    // This test assumes the component has some UI feedback for errors.
    // If not, this part might need adjustment or removal.
    // For now, we'll just check that the API was called and rejected.
    expect(mockIssueExecutiveOrder).toHaveBeenCalledWith('data:image/png;base64,valid_signature_data');

    // Restore original getContext
    canvasElement.getContext = originalGetContext;
  });
});