import {
  FormAnswer,
  JourneyMilestone,
  JourneyRecommendation,
  JourneyTodo,
  ProgramVersion,
  Tenant,
} from "@boost/types";
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatDate, renderArray, renderString } from "lib/formatters";
import { formatDisplayValue } from "lib/forms/format-display-value";
import { TenantThemeSchema } from "models/theme.zod";
import formatAnswer from "services/forms/format-answer";

// Use system fonts only for react-pdf compatibility
const getSystemFontFamily = (fontName: string): string => {
  // Map all custom fonts to system fonts
  if (fontName?.toLowerCase().includes("serif") || fontName?.toLowerCase().includes("times")) {
    return "Times-Roman";
  }
  if (fontName?.toLowerCase().includes("mono") || fontName?.toLowerCase().includes("code")) {
    return "Courier";
  }
  // Default to Helvetica for all sans-serif fonts
  return "Helvetica";
};

// Create styles based on tenant theme
const createStyles = (theme: TenantThemeSchema) =>
  StyleSheet.create({
    page: {
      flexDirection: "column",
      backgroundColor: theme.backgroundColor,
      padding: 40,
      fontFamily: getSystemFontFamily(theme.bodyFont || "Helvetica"),
    },
    header: {
      textAlign: "center",
      marginBottom: 40,
    },
    title: {
      fontSize: 24,
      fontWeight: "bold",
      color: theme.primaryColor,
      marginBottom: 10,
      fontFamily: getSystemFontFamily(theme.headingFont || "Helvetica"),
    },
    subtitle: {
      fontSize: 14,
      color: theme.secondaryColor,
    },
    section: {
      marginBottom: 30,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: "bold",
      color: theme.primaryColor,
      marginBottom: 20,
      borderBottomWidth: 2,
      borderBottomColor: theme.accentColor,
      paddingBottom: 8,
      fontFamily: getSystemFontFamily(theme.headingFont || "Helvetica"),
    },
    recommendation: {
      marginBottom: 20,
      padding: 20,
      borderWidth: 1,
      borderColor: theme.accentColor,
      backgroundColor: theme.backgroundColor,
      borderRadius: theme.borderRadius || 4,
    },
    recommendationHeader: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 15,
    },
    priorityBadge: {
      backgroundColor: theme.primaryColor,
      color: theme.primaryForegroundColor,
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 4,
      fontSize: 10,
      fontWeight: "bold",
      marginRight: 10,
    },
    recommendationTitle: {
      fontSize: 16,
      fontWeight: "bold",
      color: theme.primaryColor,
      fontFamily: getSystemFontFamily(theme.headingFont || "Helvetica"),
    },
    recommendationText: {
      fontSize: 12,
      color: theme.secondaryColor,
      lineHeight: 1.6,
      marginBottom: 15,
    },
    reasons: {
      marginTop: 15,
    },
    reasonsTitle: {
      fontSize: 10,
      fontWeight: "bold",
      color: theme.accentColor,
      marginBottom: 5,
      textTransform: "uppercase",
    },
    reasonItem: {
      fontSize: 10,
      color: theme.secondaryColor,
      marginBottom: 3,
      marginLeft: 10,
    },
    todo: {
      marginBottom: 15,
      padding: 15,
      borderLeftWidth: 4,
      borderLeftColor: "#10b981",
      backgroundColor: "#f0fdf4",
    },
    todoTitle: {
      fontSize: 12,
      fontWeight: "bold",
      color: "#065f46",
      marginBottom: 5,
    },
    todoText: {
      fontSize: 10,
      color: "#047857",
    },
    checkpoint: {
      marginBottom: 15,
      padding: 15,
      borderLeftWidth: 4,
      borderLeftColor: "#f59e0b",
      backgroundColor: "#fffbeb",
    },
    checkpointTitle: {
      fontSize: 12,
      fontWeight: "bold",
      color: "#92400e",
      marginBottom: 5,
    },
    checkpointText: {
      fontSize: 10,
      color: "#b45309",
    },
    formAnswers: {
      backgroundColor: "#f1f5f9",
      padding: 20,
      borderRadius: 8,
      marginBottom: 20,
    },
    answerItem: {
      marginBottom: 15,
      padding: 12,
      backgroundColor: theme.backgroundColor,
      borderRadius: 4,
      borderLeftWidth: 3,
      borderLeftColor: theme.primaryColor,
    },
    answerLabel: {
      fontSize: 10,
      fontWeight: "bold",
      color: theme.primaryColor,
      marginBottom: 3,
    },
    answerValue: {
      fontSize: 10,
      color: theme.secondaryColor,
      lineHeight: 1.4,
    },
    programInfo: {
      backgroundColor: "#e0f2fe",
      padding: 15,
      borderRadius: 6,
      marginTop: 15,
    },
    programTitle: {
      fontSize: 12,
      fontWeight: "bold",
      color: "#0277bd",
      marginBottom: 5,
    },
    programText: {
      fontSize: 10,
      color: "#01579b",
    },
    metadataItem: {
      fontSize: 9,
      color: "#01579b",
      marginBottom: 3,
    },
    footer: {
      textAlign: "center",
      marginTop: 40,
      paddingTop: 20,
      borderTopWidth: 1,
      borderTopColor: theme.accentColor,
      fontSize: 10,
      color: theme.secondaryColor,
    },
  });

/**
 * Secure JSON sanitizer that prevents sensitive data leakage in PDFs.
 * Detects and redacts sensitive keys, limits recursion depth, and provides
 * safe, human-friendly representations of complex objects.
 */
const sanitizeForDisplay = (
  value: any,
  maxDepth: number = 3,
  maxSize: number = 10,
  currentDepth: number = 0
): string => {
  // Prevent infinite recursion
  if (currentDepth >= maxDepth) {
    return "[Max depth reached]";
  }

  // Handle null/undefined
  if (value === null || value === undefined) {
    return "null";
  }

  // Handle primitives
  if (typeof value !== "object") {
    const str = String(value);
    // Truncate very long strings
    return str.length > 100 ? str.substring(0, 100) + "..." : str;
  }

  // Handle arrays
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return "[]";
    }
    if (value.length > maxSize) {
      return `[${value.length} items]`;
    }
    const items = value
      .slice(0, maxSize)
      .map((item) => sanitizeForDisplay(item, maxDepth, maxSize, currentDepth + 1));
    return `[${items.join(", ")}]`;
  }

  // Handle objects
  const keys = Object.keys(value);
  if (keys.length === 0) {
    return "{}";
  }

  // Sensitive key patterns to detect and redact
  const sensitivePatterns = [
    /password/i,
    /passwd/i,
    /pwd/i,
    /token/i,
    /secret/i,
    /key/i,
    /auth/i,
    /credential/i,
    /ssn/i,
    /social.*security/i,
    /email/i,
    /mail/i,
    /phone/i,
    /telephone/i,
    /credit.*card/i,
    /card.*number/i,
    /cvv/i,
    /cvc/i,
    /pin/i,
    /api.*key/i,
    /private.*key/i,
    /session.*id/i,
    /cookie/i,
    /jwt/i,
    /bearer/i,
    /oauth/i,
    /access.*token/i,
    /refresh.*token/i,
    /client.*secret/i,
    /database.*url/i,
    /connection.*string/i,
    /aws.*secret/i,
    /azure.*key/i,
    /google.*key/i,
    /stripe.*key/i,
    /paypal.*key/i,
  ];

  // Filter and sanitize keys
  const sanitizedEntries: string[] = [];
  let processedCount = 0;

  for (const key of keys) {
    if (processedCount >= maxSize) {
      sanitizedEntries.push(`...${keys.length - processedCount} more`);
      break;
    }

    // Check if key contains sensitive information
    const isSensitive = sensitivePatterns.some((pattern) => pattern.test(key));

    if (isSensitive) {
      sanitizedEntries.push(`${key}: [REDACTED]`);
    } else {
      const sanitizedValue = sanitizeForDisplay(value[key], maxDepth, maxSize, currentDepth + 1);
      sanitizedEntries.push(`${key}: ${sanitizedValue}`);
    }
    processedCount++;
  }

  return `{${sanitizedEntries.join(", ")}}`;
};

// formatValue is no longer needed - we'll use formatDisplayValue instead
export interface JourneyPDFDocumentProps {
  recommendations: JourneyRecommendation[];
  todos: JourneyTodo[];
  milestones: JourneyMilestone[];
  formAnswers: Pick<
    FormAnswer,
    "field_label_snapshot" | "value_json" | "field_type" | "question_key" | "option_key"
  >[];
  programs: ProgramVersion[];
  tenant: Tenant;
  theme: TenantThemeSchema;
}

/**
 * Renders a themed PDF Document representing a personalized business journey.
 *
 * Produces a multi-section PDF (A4) containing a header, form responses, recommendations
 * (with optional related program metadata), todos (next steps), checkpoints (milestones),
 * and a footer. Sections are rendered conditionally based on the presence of data and
 * use the provided tenant theme for styling.
 *
 * @param recommendations - Array of recommendation objects; each may include `program_id`, `rank`, `title`, `summary`, and `reasons_json`.
 * @param todos - Array of todo items; each may include `title`, `description`, and `due_at`.
 * @param milestones - Array of milestone objects; each may include `title`, `summary`, and `target_at`.
 * @param formAnswers - Array of form answer objects; fields used include `field_label_snapshot`, `question_key`, and one of `value_json`, `answer_json`, or `value_text`.
 * @param programs - Array of program objects used to resolve `program_id` on recommendations; program metadata may be read from `metadata_json`.
 * @param tenant - Tenant information (used for display name in the header).
 * @param theme - TenantThemeSchema used to generate PDF styles.
 * @returns A React-PDF Document element containing the rendered PDF content.
 */
export function JourneyPDFDocument({
  recommendations,
  todos,
  milestones,
  formAnswers,
  programs,
  tenant,
  theme,
}: JourneyPDFDocumentProps) {
  const styles = createStyles(theme);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Your Personalized Journey</Text>
          <Text style={styles.subtitle}>
            Generated for {tenant?.display_name || "Your Organization"} on{" "}
            {new Date().toLocaleDateString()}
          </Text>
        </View>

        {/* Form Answers */}
        {formAnswers.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Responses</Text>
            <View style={styles.formAnswers}>
              {(() => {
                // First, convert all form answers to a map using formatAnswer
                const answersMap: Record<string, unknown> = {};
                formAnswers.forEach((answer) => {
                  formatAnswer(answer, answersMap);
                });

                // Then format each answer for display
                return formAnswers.map((answer, index) => {
                  const fieldLabel = answer.field_label_snapshot || "Unknown Field";
                  const value = answersMap[answer.question_key];
                  const otherValue = answersMap[`${answer.question_key}_other`];

                  // Use formatDisplayValue to format the value for display
                  const displayValue = formatDisplayValue(value, answer.field_type, {
                    otherValue,
                    enable_other: !!otherValue,
                    locale: "en-US", // Default locale for PDF
                  });

                  return (
                    <View key={index} style={styles.answerItem}>
                      <Text style={styles.answerLabel}>{fieldLabel}:</Text>
                      <Text style={styles.answerValue}>{displayValue}</Text>
                    </View>
                  );
                });
              })()}
            </View>
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Responses</Text>
            <Text style={styles.recommendationText}>No form responses found for this session.</Text>
          </View>
        )}

        {/* Recommendations */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Action Plan</Text>
          {recommendations.length > 0 ? (
            recommendations.map((rec, index) => {
              const program = rec.program_id
                ? programs.find((p) => p.program_id === rec.program_id)
                : null;

              return (
                <View key={index} style={styles.recommendation}>
                  <View style={styles.recommendationHeader}>
                    <Text style={styles.priorityBadge}>Priority {rec.rank}</Text>
                    <Text style={styles.recommendationTitle}>{rec.title}</Text>
                  </View>
                  <Text style={styles.recommendationText}>{rec.summary}</Text>

                  {/* Reasons */}
                  {rec.reasons_json &&
                  Array.isArray(rec.reasons_json) &&
                  rec.reasons_json.length > 0 ? (
                    <View style={styles.reasons}>
                      <Text style={styles.reasonsTitle}>Why this matters for you:</Text>
                      {(rec.reasons_json as string[]).map((reason: string, reasonIndex: number) => (
                        <Text key={reasonIndex} style={styles.reasonItem}>
                          • {reason}
                        </Text>
                      ))}
                    </View>
                  ) : null}

                  {/* Program Info */}
                  {program && (
                    <View style={styles.programInfo}>
                      <Text style={styles.programTitle}>
                        Related Program: {program.name || "Program"}
                      </Text>
                      {program.summary && <Text style={styles.programText}>{program.summary}</Text>}

                      {/* Program Metadata */}
                      {program && (
                        <View>
                          {program.cost && (
                            <Text style={styles.metadataItem}>
                              Cost: {renderString(program.cost)}
                            </Text>
                          )}
                          {program.duration && (
                            <Text style={styles.metadataItem}>
                              Duration: {renderString(program.duration)}
                            </Text>
                          )}
                          {program.location && (
                            <Text style={styles.metadataItem}>
                              Location: {renderString(program.location)}
                            </Text>
                          )}
                          {program.deadlines && (
                            <Text style={styles.metadataItem}>
                              Deadlines: {formatDate(program.deadlines)}
                            </Text>
                          )}
                          {program.eligibility && (
                            <Text style={styles.metadataItem}>
                              Eligibility: {renderString(program.eligibility)}
                            </Text>
                          )}
                          {program.tags &&
                            Array.isArray(program.tags) &&
                            program.tags.length > 0 && (
                              <Text style={styles.metadataItem}>
                                Tags: {renderArray(program.tags)}
                              </Text>
                            )}
                        </View>
                      )}
                    </View>
                  )}
                </View>
              );
            })
          ) : (
            <Text style={styles.recommendationText}>
              No recommendations found for this session.
            </Text>
          )}
        </View>

        {/* Todos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Next Steps</Text>
          {todos.length > 0 ? (
            todos.map((todo, index) => (
              <View key={index} style={styles.todo}>
                <Text style={styles.todoTitle}>{todo.title}</Text>
                {todo.description && <Text style={styles.todoText}>{todo.description}</Text>}
                {todo.due_at && (
                  <Text style={styles.todoText}>Due: {formatDate(todo.due_at.toISOString())}</Text>
                )}
              </View>
            ))
          ) : (
            <Text style={styles.recommendationText}>No action items found for this session.</Text>
          )}
        </View>

        {/* Checkpoints */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Milestones</Text>
          {milestones.length > 0 ? (
            milestones.map((milestone, index) => (
              <View key={index} style={styles.checkpoint}>
                <Text style={styles.checkpointTitle}>{milestone.title}</Text>
                {milestone.summary && (
                  <Text style={styles.checkpointText}>{milestone.summary}</Text>
                )}
                {milestone.target_at && (
                  <Text style={styles.checkpointText}>
                    Target: {formatDate(milestone.target_at.toISOString())}
                  </Text>
                )}
              </View>
            ))
          ) : (
            <Text style={styles.recommendationText}>No milestones found for this session.</Text>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text>
            This personalized journey was generated based on your responses and is designed to help
            you achieve your goals.
          </Text>
        </View>
      </Page>
    </Document>
  );
}
