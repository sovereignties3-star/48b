import { Test, TestingModule } from '@nestjs/testing';
import { OrdersService } from './orders.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { OrderStatus } from '@prisma/client';

// Mock PrismaService
const mockPrismaService = {
  order: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('OrdersService', () => {
  let service: OrdersService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create an order and return it', async () => {
      const createOrderDto: CreateOrderDto = {
        userId: 1,
        items: [
          { productId: 1, quantity: 2, price: 10.0 },
          { productId: 2, quantity: 1, price: 25.0 },
        ],
        totalAmount: 45.0,
        status: OrderStatus.PENDING,
      };
      const expectedOrder = {
        id: 1,
        userId: 1,
        items: [
          { productId: 1, quantity: 2, price: 10.0 },
          { productId: 2, quantity: 1, price: 25.0 },
        ],
        totalAmount: 45.0,
        status: OrderStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest.spyOn(prisma.order, 'create').mockResolvedValue(expectedOrder as any);

      const result = await service.create(createOrderDto);
      expect(result).toEqual(expectedOrder);
      expect(prisma.order.create).toHaveBeenCalledWith({
        data: {
          ...createOrderDto,
          items: {
            create: createOrderDto.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.price,
            })),
          },
        },
        include: { items: true },
      });
    });
  });

  describe('findAll', () => {
    it('should return an array of orders', async () => {
      const expectedOrders = [
        {
          id: 1,
          userId: 1,
          items: [],
          totalAmount: 45.0,
          status: OrderStatus.PENDING,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 2,
          userId: 2,
          items: [],
          totalAmount: 100.0,
          status: OrderStatus.SHIPPED,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      jest.spyOn(prisma.order, 'findMany').mockResolvedValue(expectedOrders as any);

      const result = await service.findAll();
      expect(result).toEqual(expectedOrders);
      expect(prisma.order.findMany).toHaveBeenCalledWith({
        include: { items: true },
      });
    });
  });

  describe('findOne', () => {
    it('should return a single order', async () => {
      const orderId = 1;
      const expectedOrder = {
        id: orderId,
        userId: 1,
        items: [],
        totalAmount: 45.0,
        status: OrderStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest.spyOn(prisma.order, 'findUnique').mockResolvedValue(expectedOrder as any);

      const result = await service.findOne(orderId);
      expect(result).toEqual(expectedOrder);
      expect(prisma.order.findUnique).toHaveBeenCalledWith({
        where: { id: orderId },
        include: { items: true },
      });
    });

    it('should return null if order not found', async () => {
      const orderId = 99;
      jest.spyOn(prisma.order, 'findUnique').mockResolvedValue(null);

      const result = await service.findOne(orderId);
      expect(result).toBeNull();
      expect(prisma.order.findUnique).toHaveBeenCalledWith({
        where: { id: orderId },
        include: { items: true },
      });
    });
  });

  describe('update', () => {
    it('should update an order and return the updated order', async () => {
      const orderId = 1;
      const updateOrderDto: UpdateOrderDto = {
        status: OrderStatus.SHIPPED,
      };
      const expectedOrder = {
        id: orderId,
        userId: 1,
        items: [],
        totalAmount: 45.0,
        status: OrderStatus.SHIPPED,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest.spyOn(prisma.order, 'update').mockResolvedValue(expectedOrder as any);

      const result = await service.update(orderId, updateOrderDto);
      expect(result).toEqual(expectedOrder);
      expect(prisma.order.update).toHaveBeenCalledWith({
        where: { id: orderId },
        data: updateOrderDto,
        include: { items: true },
      });
    });

    it('should return null if order not found for update', async () => {
      const orderId = 99;
      const updateOrderDto: UpdateOrderDto = {
        status: OrderStatus.SHIPPED,
      };
      jest.spyOn(prisma.order, 'update').mockResolvedValue(null);

      const result = await service.update(orderId, updateOrderDto);
      expect(result).toBeNull();
      expect(prisma.order.update).toHaveBeenCalledWith({
        where: { id: orderId },
        data: updateOrderDto,
        include: { items: true },
      });
    });
  });

  describe('remove', () => {
    it('should delete an order and return the deleted order', async () => {
      const orderId = 1;
      const expectedOrder = {
        id: orderId,
        userId: 1,
        items: [],
        totalAmount: 45.0,
        status: OrderStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest.spyOn(prisma.order, 'delete').mockResolvedValue(expectedOrder as any);

      const result = await service.remove(orderId);
      expect(result).toEqual(expectedOrder);
      expect(prisma.order.delete).toHaveBeenCalledWith({
        where: { id: orderId },
        include: { items: true },
      });
    });

    it('should return null if order not found for deletion', async () => {
      const orderId = 99;
      jest.spyOn(prisma.order, 'delete').mockResolvedValue(null);

      const result = await service.remove(orderId);
      expect(result).toBeNull();
      expect(prisma.order.delete).toHaveBeenCalledWith({
        where: { id: orderId },
        include: { items: true },
      });
    });
  });
});