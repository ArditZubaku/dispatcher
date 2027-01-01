import {
  CreateProductRequest,
  CreateProductResponse,
  GrpcLoggingInterceptor,
  ProductsServiceController,
  ProductsServiceControllerMethods,
} from '@dispatcher/grpc';
import { Controller, UseInterceptors } from '@nestjs/common';
import { ProductsService } from './products.service';

@Controller()
@ProductsServiceControllerMethods()
@UseInterceptors(GrpcLoggingInterceptor)
export class ProductsController implements ProductsServiceController {
  constructor(private readonly productsService: ProductsService) {}

  async createProduct(request: CreateProductRequest): Promise<CreateProductResponse> {
    return this.productsService.createProduct(request) as unknown as Promise<CreateProductResponse>;
  }
}
