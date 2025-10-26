import { PublishCommand, SNSClient } from "@aws-sdk/client-sns";

export interface AlertMessage {
  type: "error" | "bug_report";
  title: string;
  message: string;
  correlationId?: string;
  userId?: string;
  tenantId?: string;
  metadata?: Record<string, unknown>;
  timestamp: string;
}

export class SNSAlertService {
  private snsClient: SNSClient | null;
  private topicArn: string;
  private isLocalDev: boolean;

  constructor(topicArn: string, region: string = "us-east-1") {
    this.topicArn = topicArn;
    this.isLocalDev = process.env.NODE_ENV === "development";

    // Only initialize SNS client if not in local development
    if (!this.isLocalDev) {
      this.snsClient = new SNSClient({ region });
    } else {
      this.snsClient = null;
    }
  }

  /**
   * Send an email alert for unhandled exceptions
   */
  async sendErrorAlert(error: {
    message: string;
    stack?: string;
    correlationId?: string;
    userId?: string;
    tenantId?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    const alert: AlertMessage = {
      type: "error",
      title: "🚨 Unhandled Exception",
      message: this.formatErrorMessage(error),
      correlationId: error.correlationId,
      userId: error.userId,
      tenantId: error.tenantId,
      metadata: error.metadata,
      timestamp: new Date().toISOString(),
    };

    await this.sendAlert(alert);
  }

  /**
   * Send an email alert for bug reports
   */
  async sendBugReportAlert(report: {
    message: string;
    userId?: string;
    tenantId?: string;
    userAgent?: string;
    url?: string;
    metadata?: Record<string, unknown>;
  }): Promise<void> {
    const alert: AlertMessage = {
      type: "bug_report",
      title: "🐛 Bug Report",
      message: this.formatBugReportMessage(report),
      userId: report.userId,
      tenantId: report.tenantId,
      metadata: report.metadata,
      timestamp: new Date().toISOString(),
    };

    await this.sendAlert(alert);
  }

  /**
   * Send a custom alert
   */
  async sendCustomAlert(alert: AlertMessage): Promise<void> {
    await this.sendAlert(alert);
  }

  private async sendAlert(alert: AlertMessage): Promise<void> {
    // No-op in local development
    if (this.isLocalDev) {
      console.log("🚨 [LOCAL DEV] Email Alert (no-op):", {
        title: alert.title,
        message: alert.message,
        type: alert.type,
        correlationId: alert.correlationId,
        timestamp: alert.timestamp,
      });
      return;
    }

    try {
      const emailMessage = this.formatEmailMessage(alert);

      const command = new PublishCommand({
        TopicArn: this.topicArn,
        Message: emailMessage,
        Subject: alert.title,
      });

      await this.snsClient!.send(command);
    } catch (error) {
      console.error("Failed to send email alert:", error);
      // Don't throw here to avoid infinite loops if alerting itself fails
    }
  }

  private formatErrorMessage(error: {
    message: string;
    stack?: string;
    correlationId?: string;
    userId?: string;
    tenantId?: string;
    metadata?: Record<string, unknown>;
  }): string {
    let message = `Error: ${error.message}`;

    if (error.correlationId) {
      message += `\nCorrelation ID: ${error.correlationId}`;
    }

    if (error.userId) {
      message += `\nUser ID: ${error.userId}`;
    }

    if (error.tenantId) {
      message += `\nTenant: ${error.tenantId}`;
    }

    // Include first line of stack trace if available
    if (error.stack) {
      const firstLine = error.stack.split("\n")[1]?.trim();
      if (firstLine) {
        message += `\nLocation: ${firstLine}`;
      }
    }

    return message;
  }

  private formatBugReportMessage(report: {
    message: string;
    userId?: string;
    tenantId?: string;
    userAgent?: string;
    url?: string;
    metadata?: Record<string, unknown>;
  }): string {
    let message = `Bug Report: ${report.message}`;

    if (report.userId) {
      message += `\nUser ID: ${report.userId}`;
    }

    if (report.tenantId) {
      message += `\nTenant: ${report.tenantId}`;
    }

    if (report.url) {
      message += `\nURL: ${report.url}`;
    }

    return message;
  }

  private formatEmailMessage(alert: AlertMessage): string {
    // Email can be longer, so we can include more details
    let message = `${alert.title}\n\n`;
    message += `${alert.message}\n\n`;

    if (alert.correlationId) {
      message += `Correlation ID: ${alert.correlationId}\n`;
    }

    if (alert.userId) {
      message += `User ID: ${alert.userId}\n`;
    }

    if (alert.tenantId) {
      message += `Tenant ID: ${alert.tenantId}\n`;
    }

    if (alert.timestamp) {
      const time = new Date(alert.timestamp).toLocaleString();
      message += `Timestamp: ${time}\n`;
    }

    if (alert.metadata && Object.keys(alert.metadata).length > 0) {
      message += `\nAdditional Details:\n`;
      for (const [key, value] of Object.entries(alert.metadata)) {
        message += `  ${key}: ${JSON.stringify(value)}\n`;
      }
    }

    message += `\n---\nThis alert was sent from the Boost application.`;

    return message;
  }
}

// Singleton instance
let alertService: SNSAlertService | null = null;

/**
 * Provides a singleton SNSAlertService instance configured from environment variables.
 *
 * Creates and caches an SNSAlertService using SNS_ALERT_TOPIC_ARN from the environment; in development it uses a fixed local-dev topic ARN. Throws if no effective topic ARN is available.
 *
 * @returns The shared SNSAlertService instance
 * @throws Error if an effective SNS topic ARN cannot be determined from the environment
 */
export function getAlertService(): SNSAlertService {
  if (!alertService) {
    const topicArn = process.env.SNS_ALERT_TOPIC_ARN;
    const isLocalDev = process.env.NODE_ENV === "development";

    // In local development, use a dummy topic ARN since we won't actually send emails
    const effectiveTopicArn = isLocalDev
      ? "arn:aws:sns:us-east-1:123456789012:local-dev-alerts"
      : topicArn;

    if (!effectiveTopicArn) {
      throw new Error("SNS_ALERT_TOPIC_ARN environment variable is required");
    }
    alertService = new SNSAlertService(effectiveTopicArn);
  }
  return alertService;
}