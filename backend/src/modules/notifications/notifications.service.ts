import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { INotification } from '../../database/schemas/Notification';
import { ChatGateway } from '../chat/chat.gateway';
import { ExpoPushService } from '../../common/expo-push.service';

export interface CreateNotificationInput {
  userId: string | Types.ObjectId;
  title: string;
  message: string;
  type?: INotification['type'];
  variant?: INotification['variant'];
  link?: string;
  push?: {
    priority?: 'high' | 'default';
    channelId?: 'coaching-alarm' | 'default';
    discordVoiceUrl?: string;
    orderId?: string;
  };
}

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel('Notification') private notificationModel: Model<INotification>,
    private readonly chatGateway: ChatGateway,
    private readonly expoPushService: ExpoPushService,
  ) {}

  async notifyUser(input: CreateNotificationInput) {
    try {
      const targetId = input.userId?.toString();
      if (!targetId || !Types.ObjectId.isValid(targetId)) return null;

      const created = await this.notificationModel.create({
        userId: new Types.ObjectId(targetId),
        title: input.title,
        message: input.message,
        type: input.type || 'ORDER_UPDATE',
        variant: input.variant || 'info',
        link: input.link,
        isRead: false,
      });

      const payload = created.toObject ? created.toObject() : created;
      this.chatGateway.broadcastNotification(targetId, payload);
      this.expoPushService
        .sendToUsers([targetId], {
          title: input.title,
          body: input.message,
          priority: input.push?.priority || (input.variant === 'warning' ? 'high' : 'default'),
          channelId: input.push?.channelId || 'default',
          data: {
            link: input.link,
            discordVoiceUrl: input.push?.discordVoiceUrl,
            orderId: input.push?.orderId,
            type: input.type || 'ORDER_UPDATE',
          },
        })
        .catch(() => {});
      return payload;
    } catch {
      return null;
    }
  }

  async notifyUsers(
    userIds: Array<string | Types.ObjectId>,
    payload: Omit<CreateNotificationInput, 'userId'>,
  ) {
    const uniqueIds = Array.from(
      new Set(
        userIds
          .map((id) => id?.toString())
          .filter((id): id is string => Boolean(id && Types.ObjectId.isValid(id))),
      ),
    );
    if (uniqueIds.length === 0) return [];

    try {
      const docs = await this.notificationModel.insertMany(
        uniqueIds.map((id) => ({
          userId: new Types.ObjectId(id),
          title: payload.title,
          message: payload.message,
          type: payload.type || 'ORDER_UPDATE',
          variant: payload.variant || 'info',
          link: payload.link,
          isRead: false,
        })),
      );

      for (const doc of docs) {
        const plain = doc.toObject ? doc.toObject() : doc;
        this.chatGateway.broadcastNotification(doc.userId.toString(), plain);
      }
      this.expoPushService
        .sendToUsers(uniqueIds, {
          title: payload.title,
          body: payload.message,
          priority: payload.push?.priority || (payload.variant === 'warning' ? 'high' : 'default'),
          channelId: payload.push?.channelId || 'default',
          data: {
            link: payload.link,
            discordVoiceUrl: payload.push?.discordVoiceUrl,
            orderId: payload.push?.orderId,
            type: payload.type || 'ORDER_UPDATE',
          },
        })
        .catch(() => {});
      return docs;
    } catch {
      return [];
    }
  }

  async getUserNotifications(
    userId: string,
    options?: { page?: number; limit?: number; filter?: 'all' | 'unread' },
  ) {
    const objectId = new Types.ObjectId(userId);
    const safePage = Math.max(1, Number.isFinite(options?.page) ? Number(options?.page) : 1);
    const safeLimit = Math.min(
      50,
      Math.max(1, Number.isFinite(options?.limit) ? Number(options?.limit) : 10),
    );
    const filter = options?.filter === 'unread' ? 'unread' : 'all';
    const skip = (safePage - 1) * safeLimit;

    const listQuery: Record<string, any> = { userId: objectId };
    if (filter === 'unread') {
      listQuery.isRead = false;
    }

    const [notifications, totalCount, unreadCount] = await Promise.all([
      this.notificationModel
        .find(listQuery)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      this.notificationModel.countDocuments({ userId: objectId }),
      this.notificationModel.countDocuments({ userId: objectId, isRead: false }),
    ]);

    const filteredTotal = filter === 'unread' ? unreadCount : totalCount;
    const hasMore = skip + notifications.length < filteredTotal;

    return {
      notifications,
      unreadCount,
      totalCount,
      page: safePage,
      limit: safeLimit,
      hasMore,
    };
  }

  async markAllAsRead(userId: string) {
    const objectId = new Types.ObjectId(userId);
    await this.notificationModel.updateMany(
      { userId: objectId, isRead: false },
      { isRead: true },
    );
    return { success: true };
  }

  async markOneAsRead(userId: string, notificationId: string) {
    await this.notificationModel.updateOne(
      { _id: new Types.ObjectId(notificationId), userId: new Types.ObjectId(userId) },
      { isRead: true },
    );
    return { success: true };
  }
}
