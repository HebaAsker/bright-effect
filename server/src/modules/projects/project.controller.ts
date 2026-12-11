import type { RequestHandler } from 'express';
import { success } from '../../common/utils/apiResponse';
import { toAdminProject } from './project.mapper';
import * as projectService from './project.service';
import type {
  CreateProjectBody,
  ProjectReorderBody,
  UpdateProjectBody,
} from './project.validation';

export const listPublic: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as {
      locale: 'ar' | 'en';
      category?: string;
      service?: string;
      featured?: 'true' | 'false';
      search?: string;
      page: number;
      limit: number;
      sort: '-publishedAt' | 'order' | 'title';
    };
    const result = await projectService.listPublicProjects({
      locale: query.locale,
      categorySlug: query.category,
      serviceSlug: query.service,
      featured: query.featured === undefined ? undefined : query.featured === 'true',
      search: query.search,
      page: query.page,
      limit: query.limit,
      sort: query.sort,
    });
    response.status(200).json(success(result.items, result.meta));
  } catch (error) {
    next(error);
  }
};

export const getPublicBySlug: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as { locale: 'ar' | 'en' };
    const project = await projectService.getPublicProjectBySlug(
      request.params.slug as string,
      query.locale,
    );
    response.status(200).json(success(project));
  } catch (error) {
    next(error);
  }
};

export const listAdmin: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as {
      page: number;
      limit: number;
      status?: 'draft' | 'published';
      category?: string;
      service?: string;
      featured?: 'true' | 'false';
      search?: string;
      sort: '-publishedAt' | 'order' | 'title' | '-createdAt';
    };
    const result = await projectService.listAdminProjects({
      page: query.page,
      limit: query.limit,
      status: query.status,
      category: query.category,
      service: query.service,
      featured: query.featured === undefined ? undefined : query.featured === 'true',
      search: query.search,
      sort: query.sort,
    });
    response.status(200).json(success(result.items, result.meta));
  } catch (error) {
    next(error);
  }
};

export const getOne: RequestHandler = async (request, response, next) => {
  try {
    const project = await projectService.getProjectById(request.params.id as string);
    response.status(200).json(success(toAdminProject(project)));
  } catch (error) {
    next(error);
  }
};

export const create: RequestHandler = async (request, response, next) => {
  try {
    const project = await projectService.createProject(request.body as CreateProjectBody);
    response.status(201).json(success(toAdminProject(project)));
  } catch (error) {
    next(error);
  }
};

export const update: RequestHandler = async (request, response, next) => {
  try {
    const project = await projectService.updateProject(
      request.params.id as string,
      request.body as UpdateProjectBody,
    );
    response.status(200).json(success(toAdminProject(project)));
  } catch (error) {
    next(error);
  }
};

export const setStatus: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { status: 'draft' | 'published' };
    const project = await projectService.setProjectStatus(
      request.params.id as string,
      body.status,
    );
    response.status(200).json(success(toAdminProject(project)));
  } catch (error) {
    next(error);
  }
};

export const setFeatured: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { featured: boolean };
    const project = await projectService.setProjectFeatured(
      request.params.id as string,
      body.featured,
    );
    response.status(200).json(success(toAdminProject(project)));
  } catch (error) {
    next(error);
  }
};

export const setGallery: RequestHandler = async (request, response, next) => {
  try {
    const body = request.body as { mediaIds: string[] };
    const project = await projectService.setProjectGallery(
      request.params.id as string,
      body.mediaIds,
    );
    response.status(200).json(success(toAdminProject(project)));
  } catch (error) {
    next(error);
  }
};

export const reorder: RequestHandler = async (request, response, next) => {
  try {
    await projectService.reorderProjects(request.body as ProjectReorderBody);
    response.status(200).json(success({ reordered: true }));
  } catch (error) {
    next(error);
  }
};

export const remove: RequestHandler = async (request, response, next) => {
  try {
    await projectService.deleteProject(request.params.id as string);
    response.status(204).send();
  } catch (error) {
    next(error);
  }
};
