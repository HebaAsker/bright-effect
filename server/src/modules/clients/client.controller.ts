import type { RequestHandler } from 'express';
import { success } from '../../common/utils/apiResponse';
import * as clientService from './client.service';
import type { CreateClientBody, UpdateClientBody } from './client.validation';

export const listPublic: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as { locale: 'ar' | 'en'; page: number; limit: number };
    const result = await clientService.listPublicClients(query.locale, query.page, query.limit);
    response.status(200).json(success(result.items, result.meta));
  } catch (error) {
    next(error);
  }
};

export const listAdmin: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as {
      page: number;
      limit: number;
      isActive?: 'true' | 'false';
    };
    const result = await clientService.listAdminClients({
      page: query.page,
      limit: query.limit,
      isActive: query.isActive === undefined ? undefined : query.isActive === 'true',
    });
    response.status(200).json(success(result.items, result.meta));
  } catch (error) {
    next(error);
  }
};

export const create: RequestHandler = async (request, response, next) => {
  try {
    const client = await clientService.createClient(request.body as CreateClientBody);
    response.status(201).json(success(clientService.toAdminClient(client)));
  } catch (error) {
    next(error);
  }
};

export const update: RequestHandler = async (request, response, next) => {
  try {
    const client = await clientService.updateClient(
      request.params.id as string,
      request.body as UpdateClientBody,
    );
    response.status(200).json(success(clientService.toAdminClient(client)));
  } catch (error) {
    next(error);
  }
};

export const setActive: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { isActive: boolean };
    const client = await clientService.setClientActive(request.params.id as string, body.isActive);
    response.status(200).json(success(clientService.toAdminClient(client)));
  } catch (error) {
    next(error);
  }
};

export const reorder: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { items: Array<{ id: string; order: number }> };
    await clientService.reorderClients(body.items);
    response.status(200).json(success({ reordered: true }));
  } catch (error) {
    next(error);
  }
};

export const remove: RequestHandler = async (request, response, next) => {
  try {
    await clientService.deleteClient(request.params.id as string);
    response.status(204).send();
  } catch (error) {
    next(error);
  }
};
