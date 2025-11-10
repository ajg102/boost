"use client";

import { Button } from "components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "components/ui/card";
import { Input } from "components/ui/input";
import { Label } from "components/ui/label";
import { ROI_CONFIG, calculateROI, formatCurrency } from "lib/roi-config";
import { Calculator, Clock, DollarSign, Target, TrendingUp, Users } from "lucide-react";
import { useState } from "react";

interface ROICalculation {
  staffHoursSaved: number;
  year1Savings: number;
  year2Savings: number;
  timeToPayback: number; // in months
  engagementIncrease: number;
  retentionIncrease: number;
  estimatedEmployees: number;
  hourlyRate: number;
  complexity: number;
}

/**
 * Render the ROI Calculator page UI for entering metrics and viewing calculated ROI.
 *
 * Initializes inputs from ROI_CONFIG defaults, computes ROI when the user clicks
 * "Calculate ROI", and displays calculated metrics or a prompt when no results exist.
 *
 * @returns The ROI Calculator page as a JSX element
 */
export default function ROICalculatorPage() {
  const [entrepreneursPerYear, setEntrepreneursPerYear] = useState<number>(
    ROI_CONFIG.DEFAULT_VALUES.ENTREPRENEURS_PER_YEAR
  );
  const [avgIntakeTimeHours, setAvgIntakeTimeHours] = useState<number>(
    ROI_CONFIG.DEFAULT_VALUES.AVG_INTAKE_TIME_HOURS
  );
  const [numberOfPrograms, setNumberOfPrograms] = useState<number>(
    ROI_CONFIG.DEFAULT_VALUES.NUMBER_OF_PROGRAMS
  );
  const [results, setResults] = useState<ROICalculation | null>(null);

  const handleCalculateROI = () => {
    const calculation = calculateROI(entrepreneursPerYear, avgIntakeTimeHours, numberOfPrograms);
    setResults(calculation);
  };

  return (
    <div className="bg-linear-to-br from-blue-50 to-indigo-100 pt-24 pb-12 px-4 flex-1">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Calculator className="h-8 w-8 text-primary" />
            <h1 className="text-4xl font-bold text-gray-900">ROI Calculator</h1>
          </div>
          <p className="text-lg text-gray-600  mx-auto">
            Calculate the return on investment for implementing Boost in your organization
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Input Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Input Parameters
              </CardTitle>
              <CardDescription>
                Enter your current metrics to calculate potential savings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="entrepreneurs">Entrepreneurs Per Year</Label>
                <Input
                  id="entrepreneurs"
                  type="number"
                  value={entrepreneursPerYear || ""}
                  onChange={(e) => setEntrepreneursPerYear(Number(e.target.value) || 0)}
                  placeholder="600"
                />
                <p className="text-xs text-muted-foreground">
                  Number of entrepreneurs served annually
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="intake-time">Intake Time (Hours)</Label>
                <Input
                  id="intake-time"
                  type="number"
                  step="0.1"
                  value={avgIntakeTimeHours || ""}
                  onChange={(e) => setAvgIntakeTimeHours(Number(e.target.value) || 0)}
                  placeholder="4.0"
                />
                <p className="text-xs text-muted-foreground">
                  Time team spends on reviewing intakes and collecting information
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="programs">Programs</Label>
                <Input
                  id="programs"
                  type="number"
                  value={numberOfPrograms || ""}
                  onChange={(e) => setNumberOfPrograms(Number(e.target.value) || 0)}
                  placeholder="5"
                />
                <p className="text-xs text-muted-foreground">Number of associated programs</p>
              </div>

              <Button onClick={handleCalculateROI} className="w-full" size="lg">
                Calculate ROI
              </Button>
            </CardContent>
          </Card>

          {/* Results Section */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                ROI Results
              </CardTitle>
              <CardDescription>Your potential savings and benefits with Boost</CardDescription>
            </CardHeader>
            <CardContent>
              {results ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Top Row: Year 1 and Year 2 Savings */}
                    <div className="p-6 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <DollarSign className="h-6 w-6 text-blue-600 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-blue-900 leading-tight">
                              Year 1 Savings
                            </p>
                            <p className="text-xs text-blue-700 mt-1 leading-relaxed">
                              Net savings after costs
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-2xl font-bold text-blue-900">
                            {formatCurrency(results.year1Savings)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 bg-teal-50 rounded-lg border border-teal-200">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <DollarSign className="h-6 w-6 text-teal-600 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-teal-900 leading-tight">
                              Year 2 Savings
                            </p>
                            <p className="text-xs text-teal-700 mt-1 leading-relaxed">
                              With growth, per submission only
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-2xl font-bold text-teal-900">
                            {formatCurrency(results.year2Savings)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Second Row: Staff Hours Saved and Time to Payback */}
                    <div className="p-6 bg-green-50 rounded-lg border border-green-200">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <Clock className="h-6 w-6 text-green-600 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-green-900 leading-tight">
                              Staff Hours Saved (Year 1)
                            </p>
                            <p className="text-xs text-green-700 mt-1 leading-relaxed">
                              Time efficiency gains
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-2xl font-bold text-green-900">
                            {results.staffHoursSaved.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 bg-purple-50 rounded-lg border border-purple-200">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <TrendingUp className="h-6 w-6 text-purple-600 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-purple-900 leading-tight">
                              Time to Payback
                            </p>
                            <p className="text-xs text-purple-700 mt-1 leading-relaxed">
                              Months to recover investment
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-2xl font-bold text-purple-900">
                            {results.timeToPayback} months
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Third Row: Engagement and Retention Increase */}
                    <div className="p-6 bg-orange-50 rounded-lg border border-orange-200">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <Users className="h-6 w-6 text-orange-600 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-orange-900 leading-tight">
                              Engagement Increase
                            </p>
                            <p className="text-xs text-orange-700 mt-1 leading-relaxed">
                              Additional engaged entrepreneurs
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-2xl font-bold text-orange-900">
                            +{results.engagementIncrease}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="p-6 bg-indigo-50 rounded-lg border border-indigo-200">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <Target className="h-6 w-6 text-indigo-600 mt-0.5 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-indigo-900 leading-tight">
                              Retention Increase
                            </p>
                            <p className="text-xs text-indigo-700 mt-1 leading-relaxed">
                              Additional retained entrepreneurs
                            </p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-2xl font-bold text-indigo-900">
                            +{results.retentionIncrease}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Calculator className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Enter your metrics and click "Calculate ROI" to see results</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
