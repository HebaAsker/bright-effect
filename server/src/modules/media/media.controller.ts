import type { RequestHandler } from 'express';
import { AppError } from '../../common/errors/AppError';
import { success } from '../../common/utils/apiResponse';
import { assertRealImage } from '../../common/middleware/upload';
import { toAdminMedia } from './media.mapper';
import * as mediaService from './media.service';
import type { UpdateMediaBody, UploadMediaBody } from './media.validation';
import { getLocalStorageProvider } from './storage';

export const list: RequestHandler = async (request, response, next) => {
  try {
    const query = request.validatedQuery as {
      page: number;
      limit: number;
      search?: string;
      folder?: string;
      tag?: string;
    };
    const result = await mediaService.listMedia(query);
    response.status(200).json(success(result.items, result.meta));
  } catch (error) {
    next(error);
  }
};

export const uploadOne: RequestHandler = async (request, response, next) => {
  try {
    if (!request.file) {
      throw AppError.validation('Attach a file in the "file" field', {
        fieldErrors: { file: ['A file is required'] },
      });
    }

    await assertRealImage(request.file.buffer);

    const body = (request.body ?? {}) as UploadMediaBody;
    const folder = typeof body.folder === 'string' && body.folder ? body.folder : 'general';
    const tags = Array.isArray(body.tags) ? body.tags : [];

    const media = await mediaService.storeUpload({
      buffer: request.file.buffer,
      filename: request.file.originalname,
      mimetype: request.file.mimetype,
      folder,
      tags,
      uploadedBy: request.user?.id ?? null,
    });

    response.status(201).json(success(toAdminMedia(media)));
  } catch (error) {
    next(error);
  }
};

export const uploadMany: RequestHandler = async (request, response, next) => {
  try {
    const files = (request.files ?? []) as Express.Multer.File[];

    if (files.length === 0) {
      throw AppError.validation('Attach at least one file in the "files" field', {
        fieldErrors: { files: ['At least one file is required'] },
      });
    }

    const body = (request.body ?? {}) as UploadMediaBody;
    const folder = typeof body.folder === 'string' && body.folder ? body.folder : 'general';
    const tags = Array.isArray(body.tags) ? body.tags : [];

    const created = [];
    for (const file of files) {
      await assertRealImage(file.buffer);
      created.push(
        await mediaService.storeUpload({
          buffer: file.buffer,
          filename: file.originalname,
          mimetype: file.mimetype,
          folder,
          tags,
          uploadedBy: request.user?.id ?? null,
        }),
      );
    }

    response.status(201).json(success(created.map(toAdminMedia)));
  } catch (error) {
    next(error);
  }
};

export const getOne: RequestHandler = async (request, response, next) => {
  try {
    const media = await mediaService.getMediaById(request.params.id as string);
    const usages = await mediaService.getMediaUsages(request.params.id as string);
    response.status(200).json(success({ ...toAdminMedia(media), usages }));
  } catch (error) {
    next(error);
  }
};

export const update: RequestHandler = async (request, response, next) => {
  try {
    const media = await mediaService.updateMedia(
      request.params.id as string,
      request.body as UpdateMediaBody,
    );
    response.status(200).json(success(toAdminMedia(media)));
  } catch (error) {
    next(error);
  }
};

export const remove: RequestHandler = async (request, response, next) => {
  try {
    await mediaService.deleteMedia(request.params.id as string);
    response.status(204).send();
  } catch (error) {
    next(error);
  }
};

/** Serves files written by the development storage provider. */
export const serveLocalMediaFile: RequestHandler = (request, response, next) => {
  try {
    const provider = getLocalStorageProvider();
    if (!provider) {
      throw AppError.notFound('Local media files are not served by this deployment');
    }

    const publicId = (request.params[0] ?? '') as string;
    if (!publicId) throw AppError.notFound('File not found');

    response.sendFile(provider.resolve(publicId), (error) => {
      if (error) next(AppError.notFound('File not found'));
    });
  } catch (error) {
    next(error);
  }
};
